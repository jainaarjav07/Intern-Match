const express = require("express");
const router = express.Router();

const { register, login, getMe, changePassword } = require("../controllers/authController");
const { protect } = require("../middleware/auth");
const { authValidators } = require("../utils/validators");
const { validate } = require("../middleware/validate");
const { authRateLimiter } = require("../middleware/rateLimiter");

// ✅ Register route (clean + correct)
router.post(
  "/register",
  authValidators.register,
  validate,
  (req, res, next) => {
    console.log("Sanitized Body:", req.body); // optional debug
    next();
  },
  register
);

// ✅ Login
router.post(
  "/login",
  authRateLimiter,
  authValidators.login,
  validate,
  login
);

// ✅ Get current user
router.get("/me", protect, getMe);

// ✅ Change password
router.put("/change-password", protect, changePassword);

module.exports = router;