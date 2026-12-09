const jwt = require("jsonwebtoken");
const mongoose = require("mongoose");
const User = require("../models/User");

function sendUnauthorized(res, message, code) {
  return res.status(401).json({ message, code });
}

async function protect(req, res, next) {
  const [scheme, token] = (req.headers.authorization || "").split(" ");

  if (scheme !== "Bearer" || !token) {
    return sendUnauthorized(res, "Authentication required. Please log in.", "NO_TOKEN");
  }

  let payload;
  try {
    payload = jwt.verify(token, process.env.JWT_SECRET, { algorithms: ["HS256"] });
  } catch (error) {
    if (error.name === "TokenExpiredError") {
      return sendUnauthorized(res, "Your session has expired. Please log in again.", "TOKEN_EXPIRED");
    }
    return sendUnauthorized(res, "Invalid authentication token.", "INVALID_TOKEN");
  }

  if (!mongoose.isValidObjectId(payload.id)) {
    return sendUnauthorized(res, "Invalid authentication token.", "INVALID_TOKEN");
  }

  const user = await User.findById(payload.id);
  if (!user) {
    return sendUnauthorized(res, "This account no longer exists.", "USER_NOT_FOUND");
  }

  req.user = user;
  next();
}

function authorize(...roles) {
  return function checkRole(req, res, next) {
    if (!req.user || !roles.includes(req.user.role)) {
      return res.status(403).json({
        message: "You do not have permission to access this resource.",
        code: "FORBIDDEN",
      });
    }
    next();
  };
}

module.exports = { protect, authorize };
