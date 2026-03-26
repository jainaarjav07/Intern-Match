/**
 * server.js — Main Express Application Entry Point
 *
 * BUGS FIXED:
 *  [SEC-3]  Added express-mongo-sanitize → blocks NoSQL injection ($gt, $where, etc.)
 *  [SEC-4]  Helmet now has explicit Content-Security-Policy configured
 *  [SEC-5]  /uploads is now behind JWT auth middleware, not public
 *  [SCALE-1] Graceful shutdown on SIGTERM / SIGINT
 *  [SCALE-2] unhandledRejection + uncaughtException global handlers
 *  [SCALE-3] logs/ directory created at startup if missing
 *  [SCALE-7] Required env vars validated at startup (fail-fast)
 */
"use strict";

require("dotenv").config();

// ── [SCALE-7] Fail fast if critical env vars are missing ──────────────────────
const REQUIRED_ENV = ["MONGODB_URI", "JWT_SECRET", "GEMINI_API_KEY"];
const missingEnv   = REQUIRED_ENV.filter((k) => !process.env[k]);
if (missingEnv.length) {
  console.error(`\n❌ Missing required env vars: ${missingEnv.join(", ")}`);
  console.error("   Copy server/.env.example → server/.env and fill values.\n");
  process.exit(1);
}

// ── [SCALE-3] Ensure log directory exists before Winston tries to write ────────
const fs   = require("fs");
const path = require("path");
const logsDir = path.join(__dirname, "logs");
if (!fs.existsSync(logsDir)) fs.mkdirSync(logsDir, { recursive: true });

const express       = require("express");
const cors          = require("cors");
const helmet        = require("helmet");
const morgan        = require("morgan");
const mongoSanitize = require("express-mongo-sanitize"); // [SEC-3]

const connectDB          = require("./config/db");
const { errorHandler }   = require("./middleware/errorHandler");
const { requestLogger }  = require("./middleware/logger");
const { globalRateLimiter } = require("./middleware/rateLimiter");
const { protect }        = require("./middleware/auth"); // [SEC-5]

const authRoutes           = require("./routes/authRoutes");
const candidateRoutes      = require("./routes/candidateRoutes");
const companyRoutes        = require("./routes/companyRoutes");
const internshipRoutes     = require("./routes/internshipRoutes");
const applicationRoutes    = require("./routes/applicationRoutes");
const recommendationRoutes = require("./routes/recommendationRoutes");
const adminRoutes          = require("./routes/adminRoutes");
const resumeRoutes         = require("./routes/resumeRoutes");

const app  = express();

// Trust one proxy level — fixes express-rate-limit X-Forwarded-For warning
app.set("trust proxy", 1);

connectDB();

// ── Security ─────────────────────────────────────────────────────────────────

// [SEC-4] Explicit CSP — no inline scripts, no eval, blocks XSS
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc:  ["'self'"],
      scriptSrc:   ["'self'"],
      styleSrc:    ["'self'", "'unsafe-inline'"],
      imgSrc:      ["'self'", "data:", "https:"],
      connectSrc:  ["'self'"],
      fontSrc:     ["'self'", "https://fonts.gstatic.com"],
      objectSrc:   ["'none'"],
      frameAncestors: ["'none'"],
    },
  },
  crossOriginEmbedderPolicy: false,
}));

app.use(cors({
  origin: process.env.CLIENT_URL || "http://localhost:3000",
  credentials: true,
  methods: ["GET", "POST", "PUT", "PATCH", "DELETE"],
  allowedHeaders: ["Content-Type", "Authorization"],
}));

app.use(express.json({ limit: "1mb" }));
app.use(express.urlencoded({ extended: true, limit: "1mb" }));

// [SEC-3] Strip MongoDB operators from all user input
app.use(mongoSanitize({ replaceWith: "_" }));

// ── Logging ────────────────────────────────────────────────────────────────────
if (process.env.NODE_ENV !== "test") {
  app.use(morgan(process.env.NODE_ENV === "development" ? "dev" : "combined"));
}
app.use(requestLogger);

// ── Rate limiting ──────────────────────────────────────────────────────────────
app.use("/api/", globalRateLimiter);

// ── [SEC-5] Uploads: require valid JWT — resumes are private data ─────────────
app.use("/uploads", protect, (req, res, next) => {
  if (req.path.includes("..") || req.path.includes("\\")) {
    return res.status(400).json({ success: false, message: "Invalid path" });
  }
  express.static(path.join(__dirname, "uploads"))(req, res, next);
});

// ── Health ──────────────────────────────────────────────────────────────────────
app.get("/api/health", (_req, res) => {
  res.json({ status: "ok", timestamp: new Date().toISOString(), env: process.env.NODE_ENV });
});

// ── Routes ──────────────────────────────────────────────────────────────────────
app.use("/api/auth",            authRoutes);
app.use("/api/candidates",      candidateRoutes);
app.use("/api/companies",       companyRoutes);
app.use("/api/internships",     internshipRoutes);
app.use("/api/applications",    applicationRoutes);
app.use("/api/recommendations", recommendationRoutes);
app.use("/api/admin",           adminRoutes);
app.use("/api/resume",          resumeRoutes);

app.use((_req, res) => res.status(404).json({ success: false, message: "Route not found" }));
app.use(errorHandler);

// ── [SCALE-1] Start + Graceful Shutdown ───────────────────────────────────────
const PORT = process.env.PORT || 5005;

const server = app.listen(PORT, () => {
  console.log(`🚀 Server running on ${PORT}`);
});

const gracefulShutdown = (signal) => {
  console.log(`\n${signal} — shutting down gracefully...`);
  server.close(() => {
    require("mongoose").connection.close(false).then(() => {
      console.log("MongoDB closed. Process exit.");
      process.exit(0);
    });
  });
  setTimeout(() => { console.error("Forced exit after 10s"); process.exit(1); }, 10_000).unref();
};

process.on("SIGTERM", () => gracefulShutdown("SIGTERM"));
process.on("SIGINT",  () => gracefulShutdown("SIGINT"));

// ── [SCALE-2] Global error safety nets ────────────────────────────────────────
process.on("unhandledRejection", (reason) => {
  console.error("⚠️  Unhandled Promise Rejection:", reason);
});
process.on("uncaughtException", (err) => {
  console.error("💥  Uncaught Exception:", err);
  gracefulShutdown("uncaughtException");
});

module.exports = app;