/**
 * controllers/applicationController.js — Application Management
 *
 * BUGS FIXED:
 *  [BUG-2] calculateMatchScore() returns {score, breakdown,...} — was storing
 *          the whole object as matchScore causing NaN. Now uses .score correctly.
 *  [BUG-2] Candidate Mongoose doc converted to plain object before scoring
 *          so Mongoose getters/virtuals don't interfere with math operations.
 *  [BUG-2] numericScore guarded against NaN with fallback to 0.
 *  [SEC-2] gemini-pro → gemini-1.5-flash handled in geminiService config.
 */
"use strict";

const Application = require("../models/Application");
const Candidate   = require("../models/Candidate");
const Internship  = require("../models/Internship");
const Company     = require("../models/Company");
const { sendSuccess, sendError, sendPaginated } = require("../utils/responseHandler");
const { getPaginationOptions }                  = require("../utils/helpers");
const { calculateMatchScore }                   = require("../services/matchingEngine");
const { generateMatchExplanation }              = require("../services/geminiService");
const mongoose                                  = require("mongoose");

const isValidId = (id) => mongoose.Types.ObjectId.isValid(id);

/**
 * @route   POST /api/applications/:internshipId
 * @desc    Apply to an internship
 * @access  Private (candidate)
 */
const applyToInternship = async (req, res, next) => {
  try {
    if (!isValidId(req.params.internshipId)) {
      return sendError(res, 400, "Invalid internship ID");
    }

    const candidate = await Candidate.findOne({ user: req.user._id });
    if (!candidate) return sendError(res, 404, "Candidate profile not found");

    const internship = await Internship.findById(req.params.internshipId).populate("company");
    if (!internship)                     return sendError(res, 404, "Internship not found");
    if (internship.status !== "active")  return sendError(res, 400, "This internship is no longer accepting applications");

    const existing = await Application.findOne({ candidate: candidate._id, internship: internship._id });
    if (existing) return sendError(res, 409, "You have already applied to this internship");

    // Convert Mongoose doc → plain object so math operations work cleanly
    const candidatePlain   = candidate.toObject();
    const internshipPlain  = internship.toObject();

    // Calculate match score — returns { score, breakdown, matchedSkills, ... }
    const matchResult  = calculateMatchScore(candidatePlain, internshipPlain);

    // Guard against NaN: if scoring fails for any reason, default to 0
    const rawScore     = matchResult?.score;
    const numericScore = Number.isFinite(rawScore) ? Math.round(rawScore) : 0;

    // AI explanation — non-critical, never blocks the application
    let aiExplanation = null;
    try {
      aiExplanation = await generateMatchExplanation(candidatePlain, internshipPlain, numericScore);
    } catch (aiErr) {
      // Log but don't fail — AI is optional
      console.warn("AI explanation skipped:", aiErr.message);
    }

    const application = await Application.create({
      candidate:   candidate._id,
      internship:  internship._id,
      company:     internship.company._id,
      coverLetter: (req.body.coverLetter || "").slice(0, 2000),
      matchScore:  numericScore,
      aiExplanation,
    });

    // Update denormalized counters
    await Promise.all([
      Internship.findByIdAndUpdate(internship._id, { $inc: { applicationCount: 1 } }),
      Candidate.findByIdAndUpdate(candidate._id,   { $addToSet: { appliedInternships: internship._id } }),
    ]);

    return sendSuccess(res, 201, "Application submitted successfully", application);
  } catch (error) {
    next(error);
  }
};

/**
 * @route   GET /api/applications/my-applications
 * @access  Private (candidate)
 */
const getMyApplications = async (req, res, next) => {
  try {
    const candidate = await Candidate.findOne({ user: req.user._id });
    if (!candidate) return sendError(res, 404, "Candidate profile not found");

    const { page, limit, skip } = getPaginationOptions(req.query);
    const filter = { candidate: candidate._id };

    const VALID_STATUSES = ["pending","reviewed","shortlisted","accepted","rejected","withdrawn"];
    if (req.query.status && VALID_STATUSES.includes(req.query.status)) {
      filter.status = req.query.status;
    }

    const [applications, total] = await Promise.all([
      Application.find(filter)
        .populate({
          path:     "internship",
          select:   "title location stipend duration status",
          populate: { path: "company", select: "companyName logo" },
        })
        .sort("-createdAt")
        .skip(skip)
        .limit(limit)
        .lean(),
      Application.countDocuments(filter),
    ]);

    return sendPaginated(res, applications, page, limit, total);
  } catch (error) { next(error); }
};

/**
 * @route   GET /api/applications/internship/:internshipId
 * @access  Private (company)
 */
const getInternshipApplicants = async (req, res, next) => {
  try {
    if (!isValidId(req.params.internshipId)) {
      return sendError(res, 400, "Invalid internship ID");
    }

    const company = await Company.findOne({ user: req.user._id });
    if (!company) return sendError(res, 403, "Company profile not found");

    const internship = await Internship.findOne({ _id: req.params.internshipId, company: company._id });
    if (!internship) return sendError(res, 404, "Internship not found or unauthorized");

    const { page, limit, skip } = getPaginationOptions(req.query);

    const [applications, total] = await Promise.all([
      Application.find({ internship: internship._id })
        .populate({ path: "candidate", populate: { path: "user", select: "name email" } })
        .sort("-matchScore -createdAt")
        .skip(skip)
        .limit(limit)
        .lean(),
      Application.countDocuments({ internship: internship._id }),
    ]);

    return sendPaginated(res, applications, page, limit, total);
  } catch (error) { next(error); }
};

/**
 * @route   PATCH /api/applications/:id/status
 * @access  Private (company)
 */
const updateApplicationStatus = async (req, res, next) => {
  try {
    if (!isValidId(req.params.id)) return sendError(res, 400, "Invalid application ID");

    const { status, companyNotes } = req.body;
    const VALID = ["reviewed", "shortlisted", "accepted", "rejected"];
    if (!VALID.includes(status)) {
      return sendError(res, 400, `Status must be one of: ${VALID.join(", ")}`);
    }

    const company = await Company.findOne({ user: req.user._id });
    if (!company) return sendError(res, 403, "Company profile not found");

    const application = await Application.findOne({ _id: req.params.id, company: company._id });
    if (!application) return sendError(res, 404, "Application not found or unauthorized");

    application.status     = status;
    application.reviewedAt = new Date();
    if (companyNotes) application.companyNotes = String(companyNotes).slice(0, 1000);
    if (["accepted","rejected"].includes(status)) application.decidedAt = new Date();

    await application.save();
    return sendSuccess(res, 200, `Application ${status}`, application);
  } catch (error) { next(error); }
};

/**
 * @route   PATCH /api/applications/:id/withdraw
 * @access  Private (candidate)
 */
const withdrawApplication = async (req, res, next) => {
  try {
    if (!isValidId(req.params.id)) return sendError(res, 400, "Invalid application ID");

    const candidate = await Candidate.findOne({ user: req.user._id });
    if (!candidate) return sendError(res, 404, "Candidate profile not found");

    const application = await Application.findOne({ _id: req.params.id, candidate: candidate._id });
    if (!application) return sendError(res, 404, "Application not found");
    if (["accepted","rejected"].includes(application.status)) {
      return sendError(res, 400, "Cannot withdraw a decided application");
    }
    if (application.status === "withdrawn") {
      return sendError(res, 400, "Application already withdrawn");
    }

    application.status = "withdrawn";
    await application.save();
    return sendSuccess(res, 200, "Application withdrawn");
  } catch (error) { next(error); }
};

module.exports = {
  applyToInternship,
  getMyApplications,
  getInternshipApplicants,
  updateApplicationStatus,
  withdrawApplication,
};