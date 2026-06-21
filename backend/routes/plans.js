// routes/plans.js
// -----------------------------------------------------------------------
// TASK 3 — Plan tiers (Free/Bronze/Silver/Gold) with watch-time limits,
// Razorpay payment per tier, and an email invoice sent on successful
// upgrade.
//
// Endpoints:
//   GET  /api/plans                          -> list plans + prices/limits
//   POST /api/plans/:userId/create-order      -> create Razorpay order for a tier
//   POST /api/plans/:userId/verify-payment    -> verify payment, upgrade, email invoice
//
// ⚠️ EMAIL NOTE: this uses Resend's free sandbox sender
// (onboarding@resend.dev), which works without verifying a custom domain
// — appropriate for a demo/assignment. In a real product you'd verify
// your own sending domain so emails arrive from your brand's address
// and land reliably (rather than risk spam folders).
// -----------------------------------------------------------------------
import express from "express";
import crypto from "crypto";
import { users, PLAN_WATCH_LIMITS, PLAN_PRICES_PAISE } from "../data/store.js";

const router = express.Router();

const RAZORPAY_KEY_ID = process.env.RAZORPAY_KEY_ID;
const RAZORPAY_KEY_SECRET = process.env.RAZORPAY_KEY_SECRET;
const RESEND_API_KEY = process.env.RESEND_API_KEY;

function getUser(userId) {
  return users.find((u) => u.id === userId);
}

const PLAN_LABELS = { free: "Free", bronze: "Bronze", silver: "Silver", gold: "Gold" };

// ---- GET /api/plans — list all plan tiers with price + watch limit -----
router.get("/", (req, res) => {
  const plans = Object.keys(PLAN_LABELS).map((key) => ({
    id: key,
    label: PLAN_LABELS[key],
    priceRupees: PLAN_PRICES_PAISE[key] ? PLAN_PRICES_PAISE[key] / 100 : 0,
    watchLimitSeconds: PLAN_WATCH_LIMITS[key]
  }));
  res.json({ plans });
});

// ---- POST /api/plans/:userId/create-order -------------------------------
router.post("/:userId/create-order", async (req, res) => {
  const user = getUser(req.params.userId);
  if (!user) return res.status(404).json({ error: "User not found." });

  const { plan } = req.body;
  if (!PLAN_PRICES_PAISE[plan]) {
    return res.status(400).json({ error: "Invalid or free plan — nothing to pay for." });
  }

  if (!RAZORPAY_KEY_ID || !RAZORPAY_KEY_SECRET) {
    return res.status(500).json({
      error: "Razorpay keys are not configured on the server. Add them to backend/.env."
    });
  }

  try {
    const authHeader = "Basic " + Buffer.from(`${RAZORPAY_KEY_ID}:${RAZORPAY_KEY_SECRET}`).toString("base64");
    const orderRes = await fetch("https://api.razorpay.com/v1/orders", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: authHeader },
      body: JSON.stringify({
        amount: PLAN_PRICES_PAISE[plan],
        currency: "INR",
        receipt: `plan_${plan}_${user.id}_${Date.now()}`,
        notes: { userId: user.id, plan }
      })
    });
    const orderData = await orderRes.json();
    if (!orderRes.ok) {
      return res.status(502).json({ error: "Razorpay order creation failed.", details: orderData });
    }

    res.json({
      orderId: orderData.id,
      amount: orderData.amount,
      currency: orderData.currency,
      keyId: RAZORPAY_KEY_ID,
      plan
    });
  } catch (err) {
    res.status(502).json({ error: "Could not reach Razorpay.", details: err.message });
  }
});

// ---- POST /api/plans/:userId/verify-payment ------------------------------
router.post("/:userId/verify-payment", async (req, res) => {
  const user = getUser(req.params.userId);
  if (!user) return res.status(404).json({ error: "User not found." });

  const { razorpay_order_id, razorpay_payment_id, razorpay_signature, plan } = req.body;
  if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature || !plan) {
    return res.status(400).json({ error: "Missing payment verification fields." });
  }
  if (!PLAN_PRICES_PAISE[plan]) {
    return res.status(400).json({ error: "Invalid plan." });
  }
  if (!RAZORPAY_KEY_SECRET) {
    return res.status(500).json({ error: "Razorpay secret not configured on server." });
  }

  const expectedSignature = crypto
    .createHmac("sha256", RAZORPAY_KEY_SECRET)
    .update(`${razorpay_order_id}|${razorpay_payment_id}`)
    .digest("hex");

  if (expectedSignature !== razorpay_signature) {
    return res.status(400).json({ error: "Payment verification failed — signature mismatch." });
  }

  const previousPlan = user.plan;
  user.plan = plan;

  // Send the invoice email — failure to email should NOT undo the
  // upgrade (the payment is already verified and real), so this is
  // best-effort and reported separately from the upgrade result.
  let emailResult = { sent: false, reason: null };
  try {
    emailResult = await sendInvoiceEmail(user, plan, razorpay_payment_id);
  } catch (err) {
    emailResult = { sent: false, reason: err.message };
  }

  res.json({
    message: "Payment verified. Plan upgraded.",
    plan: user.plan,
    previousPlan,
    invoiceEmail: emailResult
  });
});

async function sendInvoiceEmail(user, plan, paymentId) {
  if (!RESEND_API_KEY) {
    return { sent: false, reason: "RESEND_API_KEY not configured in backend/.env" };
  }

  const priceRupees = PLAN_PRICES_PAISE[plan] / 100;
  const watchLimit = PLAN_WATCH_LIMITS[plan];
  const watchLimitText = watchLimit === null ? "Unlimited" : `${watchLimit / 60} minutes`;

  const html = `
    <div style="font-family: sans-serif; max-width: 480px; margin: 0 auto;">
      <h2 style="color:#e0533d;">StreamHub Invoice</h2>
      <p>Hi ${user.name},</p>
      <p>Thanks for upgrading! Here are your plan details:</p>
      <table style="width:100%; border-collapse: collapse; margin: 16px 0;">
        <tr><td style="padding:6px 0; color:#666;">Plan</td><td style="padding:6px 0; font-weight:bold;">${PLAN_LABELS[plan]}</td></tr>
        <tr><td style="padding:6px 0; color:#666;">Amount paid</td><td style="padding:6px 0; font-weight:bold;">₹${priceRupees}</td></tr>
        <tr><td style="padding:6px 0; color:#666;">Watch-time limit</td><td style="padding:6px 0; font-weight:bold;">${watchLimitText}</td></tr>
        <tr><td style="padding:6px 0; color:#666;">Payment ID</td><td style="padding:6px 0; font-family:monospace; font-size:12px;">${paymentId}</td></tr>
        <tr><td style="padding:6px 0; color:#666;">Date</td><td style="padding:6px 0;">${new Date().toLocaleString()}</td></tr>
      </table>
      <p style="color:#999; font-size:12px;">This is a TEST MODE transaction — no real money was charged.</p>
    </div>
  `;

  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${RESEND_API_KEY}`,
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      from: "StreamHub <onboarding@resend.dev>",
      to: user.email,
      subject: `Your StreamHub ${PLAN_LABELS[plan]} plan invoice`,
      html
    })
  });

  const data = await res.json();
  if (!res.ok) {
    return { sent: false, reason: data.message || `Resend returned ${res.status}` };
  }
  return { sent: true, id: data.id };
}

export default router;
