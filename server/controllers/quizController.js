const mongoose = require("mongoose");
const Quiz = require("../models/Quiz");

function buildQuestions(input, existingQuestions = []) {
  if (input === undefined) return [];
  if (!Array.isArray(input)) return null;

  const existingIds = new Set(
    existingQuestions.map(function toId(question) {
      return question._id.toString();
    })
  );

  return input.map(function toQuestion(item) {
    const question = {
      text: item?.text,
      options: item?.options,
      correctAnswer: item?.correctAnswer,
    };
    if (item?._id && existingIds.has(String(item._id))) {
      question._id = item._id;
    }
    return question;
  });
}

function toQuizSummary(quiz) {
  return {
    _id: quiz._id,
    title: quiz.title,
    timeLimit: quiz.timeLimit,
    questionCount: quiz.questions.length,
    isPublished: quiz.isPublished,
    createdAt: quiz.createdAt,
    updatedAt: quiz.updatedAt,
  };
}

async function findOwnedQuiz(req, res) {
  if (!mongoose.isValidObjectId(req.params.id)) {
    res.status(404).json({ message: "Quiz not found" });
    return null;
  }

  const quiz = await Quiz.findById(req.params.id);

  if (!quiz) {
    res.status(404).json({ message: "Quiz not found" });
    return null;
  }

  if (!quiz.teacher.equals(req.user._id)) {
    res.status(403).json({ message: "You can only manage your own quizzes" });
    return null;
  }

  return quiz;
}

async function createQuiz(req, res) {
  const { title, timeLimit, questions } = req.body || {};
  const questionList = buildQuestions(questions);

  if (questionList === null) {
    return res.status(400).json({ message: "Questions must be a list" });
  }

  const quiz = await Quiz.create({
    title,
    timeLimit,
    questions: questionList,
    teacher: req.user._id,
  });

  res.status(201).json({ message: "Quiz created successfully", quiz });
}

async function getMyQuizzes(req, res) {
  const quizzes = await Quiz.find({ teacher: req.user._id }).sort({ updatedAt: -1 });
  res.json({ quizzes: quizzes.map(toQuizSummary) });
}

async function getQuizForTeacher(req, res) {
  const quiz = await findOwnedQuiz(req, res);
  if (!quiz) return;
  res.json({ quiz });
}

async function updateQuiz(req, res) {
  const quiz = await findOwnedQuiz(req, res);
  if (!quiz) return;

  const { title, timeLimit, questions } = req.body || {};

  if (title !== undefined) quiz.title = title;
  if (timeLimit !== undefined) quiz.timeLimit = timeLimit;

  if (questions !== undefined) {
    const questionList = buildQuestions(questions, quiz.questions);
    if (questionList === null) {
      return res.status(400).json({ message: "Questions must be a list" });
    }
    quiz.questions = questionList;
  }

  await quiz.save();
  res.json({ message: "Quiz updated successfully", quiz });
}

async function deleteQuiz(req, res) {
  const quiz = await findOwnedQuiz(req, res);
  if (!quiz) return;

  await quiz.deleteOne();
  res.json({ message: "Quiz deleted successfully" });
}

async function getAvailableQuizzes(req, res) {
  const quizzes = await Quiz.find({ isPublished: true })
    .select("title timeLimit questions._id teacher publishedAt createdAt")
    .populate("teacher", "name")
    .sort({ publishedAt: -1, createdAt: -1 });

  res.json({
    quizzes: quizzes.map(function toStudentQuiz(quiz) {
      return {
        _id: quiz._id,
        title: quiz.title,
        timeLimit: quiz.timeLimit,
        questionCount: quiz.questions.length,
        teacherName: quiz.teacher?.name || "Unknown teacher",
      };
    }),
  });
}

module.exports = {
  createQuiz,
  getMyQuizzes,
  getQuizForTeacher,
  updateQuiz,
  deleteQuiz,
  getAvailableQuizzes,
};
