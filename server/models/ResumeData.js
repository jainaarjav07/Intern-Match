/**
 * models/ResumeData.js — Parsed Resume Data Model
 */
const mongoose = require("mongoose");

const ResumeDataSchema = new mongoose.Schema(
  {
    candidate: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Candidate",
      required: true,
      unique: true,
    },
    rawText: { type: String },
    parsedName: { type: String },
    parsedEmail: { type: String },
    parsedPhone: { type: String },
    parsedSkills: [{ type: String }],
    parsedEducation: [
      {
        institution: String,
        degree: String,
        field: String,
        year: String,
        _id: false,
      },
    ],
    parsedExperience: [
      {
        company: String,
        role: String,
        duration: String,
        description: String,
        _id: false,
      },
    ],
    parsedProjects: [
      {
        title: String,
        description: String,
        technologies: [String],
        _id: false,
      },
    ],
    aiEnhancedSkills: [{ type: String }],
    parsingMethod: { type: String, enum: ["pdf-parse", "mammoth", "manual"] },
    parsingConfidence: { type: Number, min: 0, max: 1, default: 0 },
    parsingErrors: [{ type: String }],
    fileType: { type: String },
    filePath: { type: String },
    fileSize: { type: Number },
    parsedAt: { type: Date, default: Date.now },
  },
  {
    timestamps: true,
  }
);



module.exports = mongoose.model("ResumeData", ResumeDataSchema);