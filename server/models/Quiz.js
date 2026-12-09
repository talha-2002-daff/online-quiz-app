const mongoose = require("mongoose");

const OPTION_COUNT = 4;

function hasFourOptions(options) {
  return Array.isArray(options) && options.length === OPTION_COUNT;
}

function hasDistinctOptions(options) {
  const normalized = options.map(function normalize(option) {
    return String(option).trim().toLowerCase();
  });
  return new Set(normalized).size === normalized.length;
}

const questionSchema = new mongoose.Schema({
  text: {
    type: String,
    required: [true, "Question text is required"],
    trim: true,
    maxlength: [500, "Question text cannot exceed 500 characters"],
  },
  options: {
    type: [
      {
        type: String,
        required: [true, "Every option must have text"],
        trim: true,
        maxlength: [200, "An option cannot exceed 200 characters"],
      },
    ],
    validate: [
      { validator: hasFourOptions, message: "Each question must have exactly four options" },
      { validator: hasDistinctOptions, message: "The four options must be different" },
    ],
  },
  correctAnswer: {
    type: Number,
    required: [true, "A correct answer must be selected"],
    min: [0, "The correct answer must be one of the four options"],
    max: [OPTION_COUNT - 1, "The correct answer must be one of the four options"],
    validate: {
      validator: Number.isInteger,
      message: "The correct answer must be one of the four options",
    },
  },
});

const quizSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, "Quiz title is required"],
      trim: true,
      maxlength: [100, "Quiz title cannot exceed 100 characters"],
    },
    timeLimit: {
      type: Number,
      required: [true, "Time limit is required"],
      min: [10, "Time limit must be between 10 and 20 minutes"],
      max: [20, "Time limit must be between 10 and 20 minutes"],
      validate: {
        validator: Number.isInteger,
        message: "Time limit must be a whole number of minutes",
      },
    },
    teacher: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    questions: {
      type: [questionSchema],
      default: [],
    },
    isPublished: {
      type: Boolean,
      default: false,
    },
    publishedAt: {
      type: Date,
      default: null,
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Quiz", quizSchema);
