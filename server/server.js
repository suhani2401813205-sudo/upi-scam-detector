// server/server.js
require("dotenv").config(); // .env padhne ke liye, sabse upar hona chahiye
const express = require("express");
const cors = require("cors");
const connectDB = require("./config/db");
const authRoutes = require("./routes/auth");
const checkRoutes = require("./routes/checkRoutes");
const { authLimiter } = require("./middleware/rateLimit");

const app = express();

// Deploy ke time (Render jaise proxy ke peeche) sahi IP pakadne ke liye Day 9 mein ye line on karenge:
// app.set("trust proxy", 1);

// CORS: sirf apna frontend allow karo. CLIENT_URL .env mein (comma se alag karke kai bhi de sakte ho)
const allowedOrigins = (process.env.CLIENT_URL || "http://localhost:5173").split(",").map((s) => s.trim());
app.use(cors({ origin: allowedOrigins }));

// JSON body padhna. limit: bahut bade payload ko rokne ke liye
app.use(express.json({ limit: "20kb" }));

// Health check
app.get("/", (req, res) => {
  res.json({ message: "Server chal raha hai" });
});

// Auth routes (login/signup pe rate limit alag se, brute force rokne ke liye)
app.use("/api/auth/login", authLimiter);
app.use("/api/auth/signup", authLimiter);
app.use("/api/auth", authRoutes);

// Check, history, stats routes: /api/check, /api/history, /api/stats
app.use("/api", checkRoutes);

// Unknown /api route -> 404 JSON
app.use("/api", (req, res) => {
  res.status(404).json({ error: "Route not found" });
});

// Global error handler (jaise galat JSON body bhejne par crash na ho)
// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
  if (err.type === "entity.parse.failed") {
    return res.status(400).json({ error: "Invalid JSON in request body" });
  }
  if (err.type === "entity.too.large") {
    return res.status(413).json({ error: "Request too large" });
  }
  console.error(err);
  res.status(500).json({ error: "Server error" });
});

const PORT = process.env.PORT || 5000;

// Pehle DB connect, phir server start
connectDB().then(() => {
  app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
});
