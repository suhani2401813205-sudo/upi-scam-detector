// server/server.js
require("dotenv").config(); // .env padhne ke liye, sabse upar hona chahiye
const express = require("express");
const cors = require("cors");
const connectDB = require("./config/db");
const authRoutes = require("./routes/auth");

const app = express();
app.use(cors());
app.use(express.json());

// Health check
app.get("/", (req, res) => {
  res.json({ message: "Server chal raha hai" });
});

// Auth routes: /api/auth/signup, /api/auth/login, /api/auth/me
app.use("/api/auth", authRoutes);

const PORT = process.env.PORT || 5000;

// Pehle DB connect, phir server start
connectDB().then(() => {
  app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
});