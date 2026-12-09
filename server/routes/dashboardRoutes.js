const express = require("express");
const { getStudentDashboard, getTeacherDashboard } = require("../controllers/dashboardController");
const { protect, authorize } = require("../middleware/auth");

const router = express.Router();

router.get("/student", protect, authorize("student"), getStudentDashboard);
router.get("/teacher", protect, authorize("teacher"), getTeacherDashboard);

module.exports = router;
