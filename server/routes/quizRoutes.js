const express = require("express");
const {
  createQuiz,
  getMyQuizzes,
  getQuizForTeacher,
  updateQuiz,
  deleteQuiz,
  publishQuiz,
  unpublishQuiz,
  getAvailableQuizzes,
} = require("../controllers/quizController");
const { protect, authorize } = require("../middleware/auth");

const router = express.Router();

const teacherOnly = [protect, authorize("teacher")];
const studentOnly = [protect, authorize("student")];

router.get("/available", studentOnly, getAvailableQuizzes);

router.get("/mine", teacherOnly, getMyQuizzes);
router.post("/", teacherOnly, createQuiz);
router.get("/:id", teacherOnly, getQuizForTeacher);
router.put("/:id", teacherOnly, updateQuiz);
router.delete("/:id", teacherOnly, deleteQuiz);
router.patch("/:id/publish", teacherOnly, publishQuiz);
router.patch("/:id/unpublish", teacherOnly, unpublishQuiz);

module.exports = router;
