/**
 * controllers/resumeController.js — Resume Upload & Parsing
 */
const Candidate = require("../models/Candidate");
const ResumeData = require("../models/ResumeData");
const { sendSuccess, sendError } = require("../utils/responseHandler");
const { parseResume } = require("../services/resumeParser");
const { enhanceSkillsWithAI } = require("../services/geminiService");
const { logger } = require("../middleware/logger");
const fs = require("fs");

/**
 * @route   POST /api/resume/upload
 * @desc    Upload and parse resume
 * @access  Private (candidate)
 */
const uploadResume = async (req, res, next) => {
  try {
    if (!req.file) return sendError(res, 400, "No file uploaded");

    const candidate = await Candidate.findOne({ user: req.user._id });
    if (!candidate) return sendError(res, 404, "Candidate profile not found");

    logger.info(`Parsing resume for candidate: ${candidate._id}`);

    // Parse the uploaded file
    const parsed = await parseResume(req.file.path, req.file.mimetype);

    // Enhance skills using Gemini AI
    let aiSkills = [];
    try {
      aiSkills = await enhanceSkillsWithAI(parsed.rawText, parsed.skills);
    } catch (e) {
      logger.warn("Gemini skill enhancement failed, using raw parsed skills");
      aiSkills = parsed.skills;
    }

    const allSkills = [...new Set([...parsed.skills, ...aiSkills])];

    // Save or update resume data
    const resumeData = await ResumeData.findOneAndUpdate(
      { candidate: candidate._id },
      {
        rawText: parsed.rawText,
        parsedName: parsed.name,
        parsedEmail: parsed.email,
        parsedPhone: parsed.phone,
        parsedSkills: parsed.skills,
        parsedEducation: parsed.education,
        parsedExperience: parsed.experience,
        parsedProjects: parsed.projects,
        aiEnhancedSkills: aiSkills,
        parsingMethod: parsed.method,
        parsingConfidence: parsed.confidence,
        fileType: req.file.mimetype,
        filePath: req.file.path,
        fileSize: req.file.size,
        parsedAt: new Date(),
      },
      { upsert: true, new: true }
    );

    // Auto-update candidate profile with parsed data
    const profileUpdates = {
      resumeUrl: `/uploads/${req.file.filename}`,
      resumeOriginalName: req.file.originalname,
      resumeParsedAt: new Date(),
    };

    if (allSkills.length > 0) profileUpdates.skills = allSkills;
    if (parsed.education.length > 0) profileUpdates.education = parsed.education;
    if (parsed.experience.length > 0) profileUpdates.experience = parsed.experience;
    if (parsed.projects.length > 0) profileUpdates.projects = parsed.projects;

    await Candidate.findByIdAndUpdate(candidate._id, { $set: profileUpdates });

    return sendSuccess(res, 200, "Resume uploaded and parsed successfully", {
      resumeData,
      autoFilled: {
        skills: allSkills,
        educationCount: parsed.education.length,
        experienceCount: parsed.experience.length,
        projectsCount: parsed.projects.length,
      },
    });
  } catch (error) {
    // Clean up uploaded file on error
    if (req.file && fs.existsSync(req.file.path)) {
      fs.unlinkSync(req.file.path);
    }
    next(error);
  }
};

/**
 * @route   GET /api/resume/my-data
 * @desc    Get parsed resume data for logged-in candidate
 * @access  Private (candidate)
 */
const getMyResumeData = async (req, res, next) => {
  try {
    const candidate = await Candidate.findOne({ user: req.user._id });
    if (!candidate) return sendError(res, 404, "Profile not found");

    const data = await ResumeData.findOne({ candidate: candidate._id });
    if (!data) return sendError(res, 404, "No resume data found. Please upload a resume.");

    return sendSuccess(res, 200, "Resume data fetched", data);
  } catch (error) { next(error); }
};

module.exports = { uploadResume, getMyResumeData };
