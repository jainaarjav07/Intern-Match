/**
 * controllers/companyController.js — Company Profile Management
 */
const Company = require("../models/Company");
const User = require("../models/User");
const { sendSuccess, sendError, sendPaginated } = require("../utils/responseHandler");
const { getPaginationOptions } = require("../utils/helpers");

const getProfile = async (req, res, next) => {
  try {
    const company = await Company.findOne({ user: req.user._id })
      .populate("user", "name email createdAt");
    if (!company) return sendError(res, 404, "Company profile not found");
    return sendSuccess(res, 200, "Company profile fetched", company);
  } catch (error) { next(error); }
};

const updateProfile = async (req, res, next) => {
  try {
    const allowedFields = [
      "companyName", "description", "industry", "website", "headquarters",
      "size", "founded", "linkedIn", "contactEmail", "contactPhone",
    ];
    const updates = {};
    allowedFields.forEach((f) => { if (req.body[f] !== undefined) updates[f] = req.body[f]; });

    const company = await Company.findOneAndUpdate(
      { user: req.user._id },
      { $set: updates },
      { new: true, runValidators: true }
    ).populate("user", "name email");

    if (!company) return sendError(res, 404, "Company not found");

    await User.findByIdAndUpdate(req.user._id, { profileCompleted: true });
    return sendSuccess(res, 200, "Company profile updated", company);
  } catch (error) { next(error); }
};

const getCompanyById = async (req, res, next) => {
  try {
    const company = await Company.findById(req.params.id)
      .populate("user", "name email")
      .populate("internships");
    if (!company) return sendError(res, 404, "Company not found");
    return sendSuccess(res, 200, "Company fetched", company);
  } catch (error) { next(error); }
};

const getAllCompanies = async (req, res, next) => {
  try {
    const { page, limit, skip } = getPaginationOptions(req.query);
    const { industry, search } = req.query;
    const filter = {};
    if (industry) filter.industry = new RegExp(industry, "i");
    if (search) filter.$text = { $search: search };

    const [companies, total] = await Promise.all([
      Company.find(filter).populate("user", "name email").sort("-createdAt").skip(skip).limit(limit),
      Company.countDocuments(filter),
    ]);
    return sendPaginated(res, companies, page, limit, total);
  } catch (error) { next(error); }
};

module.exports = { getProfile, updateProfile, getCompanyById, getAllCompanies };
