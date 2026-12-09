const { toUserResponse } = require("./authController");

function getStudentDashboard(req, res) {
  res.json({
    message: `Welcome, ${req.user.name}. You are signed in as a student.`,
    user: toUserResponse(req.user),
  });
}

function getTeacherDashboard(req, res) {
  res.json({
    message: `Welcome, ${req.user.name}. You are signed in as a teacher.`,
    user: toUserResponse(req.user),
  });
}

module.exports = { getStudentDashboard, getTeacherDashboard };
