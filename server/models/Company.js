/**
 * models/Company.js — Company Profile Model
 */
const mongoose = require("mongoose");

const CompanySchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      unique: true,
    },
    companyName: {
      type: String,
      required: [true, "Company name is required"],
      trim: true,
    },
    description: { type: String, maxlength: 2000 },
    industry: { type: String },
    website: { type: String },
    logo: { type: String, default: null },
    headquarters: { type: String },
    size: {
      type: String,
      enum: ["1-10", "11-50", "51-200", "201-500", "501-1000", "1000+"],
    },
    founded: { type: Number },
    linkedIn: { type: String },
    isVerified: { type: Boolean, default: false },
    totalInternshipsPosted: { type: Number, default: 0 },
    contactEmail: { type: String },
    contactPhone: { type: String },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

// Virtual: internships posted by this company
CompanySchema.virtual("internships", {
  ref: "Internship",
  localField: "_id",
  foreignField: "company",
});


CompanySchema.index({ companyName: "text", industry: "text" });

module.exports = mongoose.model("Company", CompanySchema);