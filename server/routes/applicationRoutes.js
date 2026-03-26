const express = require("express");
const router = express.Router();
const {
  applyToInternship, getMyApplications, getInternshipApplicants,
  updateApplicationStatus, withdrawApplication,
} = require("../controllers/applicationController");
const { protect } = require("../middleware/auth");
const { authorize } = require("../middleware/roleCheck");

router.post("/:internshipId", protect, authorize("candidate"), applyToInternship);
router.get("/my-applications", protect, authorize("candidate"), getMyApplications);
router.get("/internship/:internshipId", protect, authorize("company"), getInternshipApplicants);
router.patch("/:id/status", protect, authorize("company"), updateApplicationStatus);
router.patch("/:id/withdraw", protect, authorize("candidate"), withdrawApplication);

module.exports = router;
