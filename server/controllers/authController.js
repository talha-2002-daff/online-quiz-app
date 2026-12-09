const User = require("../models/User");
const generateToken = require("../utils/generateToken");

function isNonEmptyString(value) {
  return typeof value === "string" && value.trim().length > 0;
}

function toUserResponse(user) {
  return {
    id: user._id,
    name: user.name,
    email: user.email,
    role: user.role,
  };
}

async function register(req, res) {
  const { name, email, password } = req.body || {};

  if (![name, email, password].every(isNonEmptyString)) {
    return res.status(400).json({ message: "Name, email and password are required" });
  }

  const user = await User.create({ name, email, password, role: "student" });

  res.status(201).json({
    token: generateToken(user),
    user: toUserResponse(user),
  });
}

async function login(req, res) {
  const { email, password } = req.body || {};

  if (!isNonEmptyString(email) || !isNonEmptyString(password)) {
    return res.status(400).json({ message: "Email and password are required" });
  }

  const user = await User.findOne({ email: email.trim().toLowerCase() }).select("+password");

  if (!user || !(await user.matchPassword(password))) {
    return res.status(401).json({ message: "Invalid email or password" });
  }

  res.json({
    token: generateToken(user),
    user: toUserResponse(user),
  });
}

function getMe(req, res) {
  res.json({ user: toUserResponse(req.user) });
}

module.exports = { register, login, getMe, toUserResponse };
