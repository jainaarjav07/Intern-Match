/**
 * controllers/authController.js — Authentication Controller
 * Handles register, login, profile fetch, password change
 */
const User = require("../models/User");
const Candidate = require("../models/Candidate");
const Company = require("../models/Company");
const { generateToken } = require("../middleware/auth");
const { sendSuccess, sendError } = require("../utils/responseHandler");
const { logger } = require("../middleware/logger");

/**
 * @route   POST /api/auth/register
 * @desc    Register a new user (candidate or company)
 * @access  Public
 */
const register = async (req, res, next) => {
  try {
    const { name, email, password, role } = req.body;

    const existing = await User.findOne({ email });
    if (existing) {
      return sendError(res, 409, "An account with this email already exists");
    }

    const user = await User.create({ name, email, password, role });

    // Create corresponding profile based on role
    if (role === "candidate") {
      await Candidate.create({ user: user._id });
    } else if (role === "company") {
      await Company.create({ user: user._id, companyName: name });
    }

    const token = generateToken(user._id, user.role);

    logger.info(`New user registered: ${email} (${role})`);

    return sendSuccess(res, 201, "Account created successfully", {
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        profileCompleted: user.profileCompleted,
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @route   POST /api/auth/login
 * @desc    Login and get JWT token
 * @access  Public
 */
const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    const user = await User.findOne({ email }).select("+password");
    if (!user) {
      return sendError(res, 401, "Invalid email or password");
    }

    const isMatch = await user.matchPassword(password);
    if (!isMatch) {
      return sendError(res, 401, "Invalid email or password");
    }

    if (!user.isActive) {
      return sendError(res, 403, "Your account has been deactivated");
    }

    await user.updateLastLogin();
    const token = generateToken(user._id, user.role);

    logger.info(`User logged in: ${email}`);

    return sendSuccess(res, 200, "Login successful", {
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        profileCompleted: user.profileCompleted,
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @route   GET /api/auth/me
 * @desc    Get logged-in user profile
 * @access  Private
 */
const getMe = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id);
    let profile = null;

    if (user.role === "candidate") {
      profile = await Candidate.findOne({ user: user._id });
    } else if (user.role === "company") {
      profile = await Company.findOne({ user: user._id });
    }

    return sendSuccess(res, 200, "User fetched", { user, profile });
  } catch (error) {
    next(error);
  }
};

/**
 * @route   PUT /api/auth/change-password
 * @desc    Change user password
 * @access  Private
 */
const changePassword = async (req, res, next) => {
  try {
    const { currentPassword, newPassword } = req.body;
    const user = await User.findById(req.user._id).select("+password");

    const isMatch = await user.matchPassword(currentPassword);
    if (!isMatch) {
      return sendError(res, 400, "Current password is incorrect");
    }

    user.password = newPassword;
    await user.save();

    return sendSuccess(res, 200, "Password changed successfully");
  } catch (error) {
    next(error);
  }
};

module.exports = { register, login, getMe, changePassword };
