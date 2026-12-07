// server/routes/checkRoutes.js
// Saare routes login ke baad hi chalenge (har route pe protect middleware).
//   POST   /api/check          -> message analyse karo (ML service se), result save karo
//   GET    /api/history        -> user ki past checks (pagination + filter + search)
//   DELETE /api/history        -> user ki saari history delete
//   DELETE /api/history/:id    -> ek check delete
//   GET    /api/stats          -> Dashboard ke numbers
const express = require("express");
const mongoose = require("mongoose");
const protect = require("../middleware/auth");
const Check = require("../models/Check");
const { checkLimiter } = require("../middleware/rateLimit");
const { analyzeText } = require("../services/mlClient");
const maskSensitive = require("../utils/mask");

const router = express.Router();
// NOTE: protect ko router.use() mein NAHI lagaya, har route pe alag lagaya hai.
// Warna ye router "/api" ke neeche aane wale har galat URL pe bhi "Token missing" bol deta.

const MAX_TEXT = 1000; // frontend ke character counter jaisa limit

// ---------------------------------------------------------------
// POST /api/check
// ---------------------------------------------------------------
router.post("/check", protect, checkLimiter, async (req, res) => {
  try {
    const text = typeof req.body.text === "string" ? req.body.text.trim() : "";
    if (!text) return res.status(400).json({ error: "Please paste a message to check" });
    if (text.length > MAX_TEXT) {
      return res.status(400).json({ error: `Message is too long (max ${MAX_TEXT} characters)` });
    }

    // 1. ML service se analysis (ASLI text bhejte hain)
    let result;
    try {
      result = await analyzeText(text);
    } catch (err) {
      // ML service ke alag-alag fail hone ke alag friendly messages
      if (err.code === "ML_TIMEOUT") {
        return res.status(504).json({ error: "Analysis took too long. Please try again." });
      }
      if (err.code === "ML_BAD_RESPONSE" && err.status === 422) {
        return res.status(400).json({ error: "This message could not be analysed" });
      }
      console.error("ML service error:", err.message);
      return res.status(503).json({ error: "Analysis service is unavailable. Please try again shortly." });
    }

    // 2. DB mein sirf MASKED text save karo
    const saved = await Check.create({
      user: req.userId,
      text: maskSensitive(text),
      riskScore: result.risk_score,
      level: result.level,
      mlScore: result.ml_score,
      rulesScore: result.rules_score,
      language: result.language,
      reasons: result.reasons,
      // Highlights mein bhi asli phrases hote hain (jaise "OTP 628391 bhejein"), isliye DB ke liye ye bhi mask karo
      highlights: (result.highlights || []).map(maskSensitive),
    });

    // 3. Frontend ko saaf, camelCase response
    res.status(201).json({
      id: saved._id,
      riskScore: saved.riskScore,
      level: saved.level,
      mlScore: saved.mlScore,
      rulesScore: saved.rulesScore,
      language: saved.language,
      reasons: saved.reasons,
      // Response mein ASLI highlights jaate hain (UI user ke apne text pe unhe highlight karega),
      // ye DB mein save nahi hote, sirf masked version save hota hai
      highlights: result.highlights,
      createdAt: saved.createdAt,
    });
  } catch (err) {
    console.error("POST /check failed:", err);
    res.status(500).json({ error: "Server error" });
  }
});

// ---------------------------------------------------------------
// GET /api/history?page=1&limit=10&level=Scam&q=kyc
// ---------------------------------------------------------------
router.get("/history", protect, async (req, res) => {
  try {
    const page = Math.max(parseInt(req.query.page) || 1, 1);
    const limit = Math.min(Math.max(parseInt(req.query.limit) || 10, 1), 50); // 1 se 50 ke beech
    const filter = { user: req.userId }; // sirf apni history

    if (["Safe", "Suspicious", "Scam"].includes(req.query.level)) {
      filter.level = req.query.level;
    }
    if (req.query.q) {
      // User ka search text regex mein jaane se pehle escape karo (security)
      const safe = String(req.query.q).slice(0, 100).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      filter.text = { $regex: safe, $options: "i" };
    }

    const [items, total] = await Promise.all([
      Check.find(filter)
        .sort({ createdAt: -1 })        // latest pehle
        .skip((page - 1) * limit)       // pagination
        .limit(limit)
        .lean(),                        // plain objects (tez)
      Check.countDocuments(filter),
    ]);

    res.json({
      items: items.map((c) => ({
        id: c._id,
        snippet: c.text.length > 90 ? c.text.slice(0, 90) + "..." : c.text,
        riskScore: c.riskScore,
        level: c.level,
        language: c.language,
        createdAt: c.createdAt,
      })),
      page,
      limit,
      total,
      totalPages: Math.max(Math.ceil(total / limit), 1),
    });
  } catch (err) {
    console.error("GET /history failed:", err);
    res.status(500).json({ error: "Server error" });
  }
});

// ---------------------------------------------------------------
// DELETE /api/history  (saari history)  -- :id wale route se PEHLE likhna zaroori hai
// ---------------------------------------------------------------
router.delete("/history", protect, async (req, res) => {
  try {
    const r = await Check.deleteMany({ user: req.userId });
    res.json({ deleted: r.deletedCount });
  } catch (err) {
    res.status(500).json({ error: "Server error" });
  }
});

// ---------------------------------------------------------------
// DELETE /api/history/:id
// ---------------------------------------------------------------
router.delete("/history/:id", protect, async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ error: "Invalid id" });
    }
    // user bhi match karte hain: koi doosre ka record delete na kar sake
    const doc = await Check.findOneAndDelete({ _id: req.params.id, user: req.userId });
    if (!doc) return res.status(404).json({ error: "Check not found" });
    res.json({ deleted: 1 });
  } catch (err) {
    res.status(500).json({ error: "Server error" });
  }
});

// ---------------------------------------------------------------
// GET /api/stats  (Dashboard)
// ---------------------------------------------------------------
router.get("/stats", protect, async (req, res) => {
  try {
    // aggregate() mein mongoose id ko khud ObjectId nahi banata, isliye manually
    const userId = new mongoose.Types.ObjectId(req.userId);
    const TZ = "Asia/Kolkata";
    const since = new Date(Date.now() - 8 * 24 * 60 * 60 * 1000); // 8 din peeche (7 din cover karne ke liye)

    const [byLevel, weeklyRaw, topReasons, recent] = await Promise.all([
      // 1. Level-wise count + average risk
      Check.aggregate([
        { $match: { user: userId } },
        { $group: { _id: "$level", count: { $sum: 1 }, avg: { $avg: "$riskScore" } } },
      ]),
      // 2. Pichle din ka din-wise count
      Check.aggregate([
        { $match: { user: userId, createdAt: { $gte: since } } },
        { $group: { _id: { $dateToString: { format: "%Y-%m-%d", date: "$createdAt", timezone: TZ } }, count: { $sum: 1 } } },
      ]),
      // 3. Sabse zyada aane wale scam reasons ("Top scam types" chart)
      Check.aggregate([
        { $match: { user: userId, level: { $in: ["Suspicious", "Scam"] } } },
        { $unwind: "$reasons" },
        { $match: { "reasons.type": "risk" } },
        { $group: { _id: "$reasons.text", count: { $sum: 1 } } },
        { $sort: { count: -1 } },
        { $limit: 5 },
      ]),
      // 4. Recent 5 checks
      Check.find({ user: userId }).sort({ createdAt: -1 }).limit(5).lean(),
    ]);

    // Level counts (jo level nahi mila uska 0)
    const counts = { Safe: 0, Suspicious: 0, Scam: 0 };
    let total = 0, weightedSum = 0;
    byLevel.forEach((r) => {
      counts[r._id] = r.count;
      total += r.count;
      weightedSum += r.avg * r.count;
    });

    // Pichle 7 din, jis din kuch nahi hua uska 0 bhi (chart mein gap na rahe)
    const map = Object.fromEntries(weeklyRaw.map((d) => [d._id, d.count]));
    const weekly = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date(Date.now() - i * 24 * 60 * 60 * 1000);
      const key = d.toLocaleDateString("en-CA", { timeZone: TZ }); // "YYYY-MM-DD"
      weekly.push({ date: key, count: map[key] || 0 });
    }

    res.json({
      total,
      counts,
      avgRisk: total ? Math.round((weightedSum / total) * 10) / 10 : 0,
      weekly,
      topReasons: topReasons.map((r) => ({ text: r._id, count: r.count })),
      recent: recent.map((c) => ({
        id: c._id,
        snippet: c.text.length > 60 ? c.text.slice(0, 60) + "..." : c.text,
        level: c.level,
        riskScore: c.riskScore,
        createdAt: c.createdAt,
      })),
    });
  } catch (err) {
    console.error("GET /stats failed:", err);
    res.status(500).json({ error: "Server error" });
  }
});

module.exports = router;