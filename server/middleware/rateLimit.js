// server/middleware/rateLimit.js
// Rate limiting: ek IP se bahut zyada requests aayein toh rok do.
// Do wajah: (1) ML service pe bojh na pade, (2) login pe password-guessing (brute force) rukey.
const { rateLimit } = require("express-rate-limit");

// /api/check: 1 minute mein max 30 checks
const checkLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: "Too many checks. Please wait a minute and try again." },
});

// login / signup: 15 minute mein max 20 koshishein
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: "Too many attempts. Please try again after 15 minutes." },
});

module.exports = { checkLimiter, authLimiter };
