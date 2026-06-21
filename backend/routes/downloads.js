// routes/downloads.js
import express from "express";
import crypto from "crypto";
import { users, videos } from "../data/store.js";

const router = express.Router();

const RAZORPAY_KEY_ID = process.env.RAZORPAY_KEY_ID;
const RAZORPAY_KEY_SECRET = process.env.RAZORPAY_KEY_SECRET;
const PREMIUM_PRICE_PAISE = 9900; // ₹99.00, in paise (Razorpay's smallest unit)

function todayString() {
  return new Date().toISOString().slice(0, 10); // YYYY-MM-DD
}

function getUser(userId) {
  return users.find((u) => u.id === userId);
}

// ---- GET /api/downloads/:userId — list this user's downloads ----------
router.get("/:userId", (req, res) => {
  const user = getUser(req.params.userId);
  if (!user) return res.status(404).json({ error: "User not found." });
  res.json({ downloads: user.downloads, plan: user.plan });
});

// ---- POST /api/downloads/:userId — attempt to download a video --------
router.post("/:userId", (req, res) => {
  const user = getUser(req.params.userId);
  if (!user) return res.status(404).json({ error: "User not found." });

  const { videoId } = req.body;
  const video = videos.find((v) => v.id === videoId);
  if (!video) return res.status(404).json({ error: "Video not found." });

  const today = todayString();
  if (user.lastDownloadDate !== today) {
    user.downloadsToday = 0;
    user.lastDownloadDate = today;
  }

  const isPremium = user.plan !== "free";

  if (!isPremium && user.downloadsToday >= 1) {
    return res.status(403).json({
      error: "Free plan allows 1 download per day. Upgrade to premium for unlimited downloads.",
      requiresUpgrade: true
    });
  }

  user.downloadsToday += 1;
  user.downloads.push({ videoId, downloadedAt: new Date().toISOString() });

  res.json({
    message: "Download recorded.",
    downloadUrl: video.url,
    downloadsToday: user.downloadsToday,
    plan: user.plan
  });
});

// ---- POST /api/downloads/:userId/create-order --------------------------
router.post("/:userId/create-order", async (req, res) => {
  const user = getUser(req.params.userId);
  if (!user) return res.status(404).json({ error: "User not found." });

  if (!RAZORPAY_KEY_ID || !RAZORPAY_KEY_SECRET) {
    return res.status(500).json({
      error: "Razorpay keys are not configured on the server. Add RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET to backend/.env."
    });
  }

  try {
    const authHeader = "Basic " + Buffer.from(`${RAZORPAY_KEY_ID}:${RAZORPAY_KEY_SECRET}`).toString("base64");
    const orderRes = await fetch("https://api.razorpay.com/v1/orders", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: authHeader
      },
      body: JSON.stringify({
        amount: PREMIUM_PRICE_PAISE,
        currency: "INR",
        receipt: `premium_${user.id}_${Date.now()}`,
        notes: { userId: user.id, purpose: "premium_upgrade" }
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
      keyId: RAZORPAY_KEY_ID
    });
  } catch (err) {
    res.status(502).json({ error: "Could not reach Razorpay.", details: err.message });
  }
});

// ---- POST /api/downloads/:userId/verify-payment -------------------------
router.post("/:userId/verify-payment", (req, res) => {
  const user = getUser(req.params.userId);
  if (!user) return res.status(404).json({ error: "User not found." });

  const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = req.body;
  if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
    return res.status(400).json({ error: "Missing payment verification fields." });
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

  user.plan = "premium";
  res.json({ message: "Payment verified. Account upgraded to premium.", plan: user.plan });
});

export default router;