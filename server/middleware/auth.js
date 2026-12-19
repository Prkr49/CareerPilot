const jwt = require("jsonwebtoken");

module.exports = function (req, res, next) {
  const authHeader = req.header("authorization") || "";
  const bearerToken = authHeader.startsWith("Bearer ")
    ? authHeader.slice(7).trim()
    : "";
  const token = req.header("x-auth-token") || bearerToken;

  if (!token) {
    return res.status(401).json({ msg: "No token, authorization denied" });
  }

  if (!process.env.JWT_SECRET) {
    console.error("JWT_SECRET is not configured");
    return res.status(500).json({ msg: "Server authentication is not configured" });
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.user = decoded.id;
    next();
  } catch (err) {
    return res.status(401).json({ msg: "Token is not valid or has expired" });
  }
};
