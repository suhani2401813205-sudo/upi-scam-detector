// server/models/Check.js
// Har "check" (user ne ek message analyse kiya) ka record.
const mongoose = require("mongoose");

const reasonSchema = new mongoose.Schema(
  {
    type: { type: String, enum: ["risk", "safe"], required: true },
    text: { type: String, required: true },
    severity: { type: String, enum: ["high", "medium", "low"], default: "low" },
  },
  { _id: false } // reasons ko alag id nahi chahiye
);

const checkSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    text: { type: String, required: true },          // MASKED text (asli nahi)
    riskScore: { type: Number, required: true, min: 0, max: 100 },
    level: { type: String, enum: ["Safe", "Suspicious", "Scam"], required: true },
    mlScore: { type: Number },
    rulesScore: { type: Number },
    language: { type: String },
    reasons: [reasonSchema],
    highlights: [String],
  },
  { timestamps: true } // createdAt, updatedAt auto
);

// History hamesha "is user ke, latest pehle" order mein dikhegi: is query ko tez karne ke liye index
checkSchema.index({ user: 1, createdAt: -1 });

module.exports = mongoose.model("Check", checkSchema);
