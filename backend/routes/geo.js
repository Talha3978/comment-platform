// routes/geo.js
import express from "express";

const router = express.Router();

router.get("/", async (req, res) => {
  const forwardedFor = req.headers["x-forwarded-for"];
  const visitorIp = forwardedFor ? forwardedFor.split(",")[0].trim() : null;

  const providers = [
    async () => {
      const url = visitorIp ? `https://ipapi.co/${visitorIp}/json/` : `https://ipapi.co/json/`;
      const r = await fetch(url);
      if (!r.ok) throw new Error(`ipapi.co returned ${r.status}`);
      const d = await r.json();
      if (d.error) throw new Error(d.reason || "ipapi.co error");
      return { state: d.region || null, country: d.country_name || null, city: d.city || null };
    },
    async () => {
      const url = visitorIp ? `http://ip-api.com/json/${visitorIp}` : `http://ip-api.com/json/`;
      const r = await fetch(url);
      if (!r.ok) throw new Error(`ip-api.com returned ${r.status}`);
      const d = await r.json();
      if (d.status !== "success") throw new Error(d.message || "ip-api.com error");
      return { state: d.regionName || null, country: d.country || null, city: d.city || null };
    }
  ];

  let lastError = null;
  for (const tryProvider of providers) {
    try {
      const result = await tryProvider();
      return res.json(result);
    } catch (err) {
      lastError = err;
    }
  }

  res.status(502).json({ error: "Geolocation lookup failed.", details: lastError?.message });
});

export default router;