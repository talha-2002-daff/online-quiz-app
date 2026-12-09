const mongoose = require("mongoose");
const Quiz = require("../models/Quiz");
const Attempt = require("../models/Attempt");

const MIN_QUESTIONS_TO_PUBLISH = 3;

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

function normalizeText(value) {
  return String(value ?? "").trim();
}

function questionsChanged(existingQuestions, incomingQuestions) {
  if (existingQuestions.length !== incomingQuestions.length) return true;

  return incomingQuestions.some(function differs(incoming, index) {
    const existing = existingQuestions[index];
    const incomingOptions = Array.isArray(incoming.options) ? incoming.options : [];
    return (
      normalizeText(incoming.text) !== existing.text ||
      Number(incoming.correctAnswer) !== existing.correctAnswer ||
      incomingOptions.length !== existing.options.length ||
      incomingOptions.some(function optionDiffers(option, optionIndex) {
        return normalizeText(option) !== existing.options[optionIndex];
      })
    );
  });
}

async function countAttempts(quizId) {
  return Attempt.countDocuments({ quiz: quizId });
}

async function countAttemptsByQuiz(quizIds) {
  const results = await Attempt.aggregate([
    { $match: { quiz: { $in: quizIds } } },
    { $group: { _id: "$quiz", count: { $sum: 1 } } },
  ]);
  const counts = new Map();
  for (const result of results) {
    counts.set(result._id.toString(), result.count);
  }
  return counts;
}

function toQuizSummary(quiz, attemptCount = 0) {
  return {
    _id: quiz._id,
    title: quiz.title,
    timeLimit: quiz.timeLimit,
    questionCount: quiz.questions.length,
    isPublished: quiz.isPublished,
    publishedAt: quiz.publishedAt,
    attemptCount,
    isLocked: attemptCount > 0,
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
  const counts = await countAttemptsByQuiz(quizzes.map((quiz) => quiz._id));

  res.json({
    quizzes: quizzes.map(function toSummary(quiz) {
      return toQuizSummary(quiz, counts.get(quiz._id.toString()) || 0);
    }),
  });
}

async function getQuizForTeacher(req, res) {
  const quiz = await findOwnedQuiz(req, res);
  if (!quiz) return;

  const attemptCount = await countAttempts(quiz._id);
  res.json({ quiz, attemptCount, isLocked: attemptCount > 0 });
}

async function updateQuiz(req, res) {
  const quiz = await findOwnedQuiz(req, res);
  if (!quiz) return;

  const { title, timeLimit, questions } = req.body || {};
  const attemptCount = await countAttempts(quiz._id);
  const isLocked = attemptCount > 0;

  if (isLocked && timeLimit !== undefined && Number(timeLimit) !== quiz.timeLimit) {
    return res.status(409).json({
      message: "This quiz already has student attempts, so its time limit can no longer be changed.",
    });
  }

  if (title !== undefined) quiz.title = title;
  if (timeLimit !== undefined) quiz.timeLimit = timeLimit;

  if (questions !== undefined) {
    const questionList = buildQuestions(questions, quiz.questions);
    if (questionList === null) {
      return res.status(400).json({ message: "Questions must be a list" });
    }

    if (isLocked) {
      if (questionsChanged(quiz.questions, questionList)) {
        return res.status(409).json({
          message: "This quiz already has student attempts, so its questions can no longer be changed.",
        });
      }
    } else {
      if (quiz.isPublished && questionList.length < MIN_QUESTIONS_TO_PUBLISH) {
        return res.status(400).json({
          message: `A published quiz must keep at least ${MIN_QUESTIONS_TO_PUBLISH} questions. Unpublish it first to remove more.`,
        });
      }
      quiz.questions = questionList;
    }
  }

  await quiz.save();
  res.json({ message: "Quiz updated successfully", quiz, attemptCount, isLocked });
}

async function deleteQuiz(req, res) {
  const quiz = await findOwnedQuiz(req, res);
  if (!quiz) return;

  if (await Attempt.exists({ quiz: quiz._id })) {
    return res.status(409).json({
      message: "This quiz has student attempts and cannot be deleted. You can unpublish it instead.",
    });
  }

  await quiz.deleteOne();
  res.json({ message: "Quiz deleted successfully" });
}

async function publishQuiz(req, res) {
  const quiz = await findOwnedQuiz(req, res);
  if (!quiz) return;

  if (quiz.questions.length < MIN_QUESTIONS_TO_PUBLISH) {
    return res.status(400).json({
      message: `A quiz needs at least ${MIN_QUESTIONS_TO_PUBLISH} questions before it can be published. This quiz has ${quiz.questions.length}.`,
    });
  }

  await quiz.validate();

  const updated = await Quiz.findOneAndUpdate(
    {
      _id: quiz._id,
      teacher: req.user._id,
      [`questions.${MIN_QUESTIONS_TO_PUBLISH - 1}`]: { $exists: true },
    },
    { $set: { isPublished: true, publishedAt: quiz.isPublished ? quiz.publishedAt : new Date() } },
    { returnDocument: "after" }
  );

  if (!updated) {
    return res.status(409).json({ message: "The quiz changed while publishing. Please refresh and try again." });
  }

  const attemptCount = await countAttempts(updated._id);
  res.json({
    message: quiz.isPublished ? "Quiz is already published" : "Quiz published successfully",
    quiz: toQuizSummary(updated, attemptCount),
  });
}

async function unpublishQuiz(req, res) {
  const quiz = await findOwnedQuiz(req, res);
  if (!quiz) return;

  const updated = await Quiz.findOneAndUpdate(
    { _id: quiz._id, teacher: req.user._id },
    { $set: { isPublished: false } },
    { returnDocument: "after" }
  );

  if (!updated) {
    return res.status(404).json({ message: "Quiz not found" });
  }

  const attemptCount = await countAttempts(updated._id);
  res.json({
    message: quiz.isPublished ? "Quiz unpublished successfully" : "Quiz is already unpublished",
    quiz: toQuizSummary(updated, attemptCount),
  });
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
  publishQuiz,
  unpublishQuiz,
  getAvailableQuizzes,
};
