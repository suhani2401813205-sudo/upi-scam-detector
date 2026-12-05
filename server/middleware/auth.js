// server/middleware/auth.js
const jwt = require("jsonwebtoken");

// Yeh "guard" hai: token sahi hai toh aage jaane do, warna rok do
const protect = (req, res, next) => {
  // Token header mein aata hai: "Authorization: Bearer <token>"
  const header = req.headers.authorization;
  if (!header || !header.startsWith("Bearer ")) {
    return res.status(401).json({ error: "Token missing hai" });
  }

  try {
    const token = header.split(" ")[1];
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.userId = decoded.id; // aage ke routes ko user ki id mil jaayegi
    next();
  } catch (err) {
    return res.status(401).json({ error: "Token galat ya expire ho gaya" });
  }
};

module.exports = protect;