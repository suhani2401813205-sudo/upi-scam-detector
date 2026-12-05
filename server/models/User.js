// server/models/User.js
const mongoose = require("mongoose");

// User ka structure (schema)
const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true },
    password: { type: String, required: true, minlength: 6 },
  },
  { timestamps: true } // createdAt, updatedAt auto add hote hain
);

module.exports = mongoose.model("User", userSchema);