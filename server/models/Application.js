/**
 * models/Application.js — Internship Application Model
 */
const mongoose = require("mongoose");

const ApplicationSchema = new mongoose.Schema(
  {
    candidate: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Candidate",
      required: true,
    },
    internship: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Internship",
      required: true,
    },
    company: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Company",
      required: true,
    },
    coverLetter: { type: String, maxlength: 2000 },
    status: {
      type: String,
      enum: ["pending", "reviewed", "shortlisted", "accepted", "rejected", "withdrawn"],
      default: "pending",
    },
    matchScore: { type: Number, default: 0, min: 0, max: 100 },
    aiExplanation: { type: String, default: null },
    companyNotes: { type: String, select: false },
    reviewedAt: { type: Date },
    decidedAt: { type: Date },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

// Prevent duplicate applications
ApplicationSchema.index({ candidate: 1, internship: 1 }, { unique: true });
ApplicationSchema.index({ internship: 1, status: 1 });
ApplicationSchema.index({ candidate: 1, status: 1 });
ApplicationSchema.index({ company: 1, status: 1 });

module.exports = mongoose.model("Application", ApplicationSchema);
