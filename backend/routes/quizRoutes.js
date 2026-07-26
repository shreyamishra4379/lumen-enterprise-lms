const express = require("express");
const router = express.Router();

const Course = require("../models/Course");
const Quiz = require("../models/quizModel");
const QuizSubmission = require("../models/QuizSubmission");
const { protect } = require("../middleware/authMiddleware");
const {
  createQuiz,
  getQuizzesByCourse,
  updateQuiz,
  deleteQuiz,
  addQuestion,
  updateQuestion,
  deleteQuestion
} = require("../controllers/quizController");

router.get("/test", (req, res) => {
  res.send("Quiz routes working");
});

router.post("/create", protect, createQuiz);
router.get("/course/:courseId", protect, getQuizzesByCourse);

async function quizQueryForUser(user) {
  if (user.role === "teacher") {
    return { createdBy: user.id };
  }

  if (user.role === "student") {
    const courses = await Course.find({ students: user.id }).select("_id");
    return { course: { $in: courses.map((course) => course._id) } };
  }

  return {};
}

router.get("/", protect, async (req, res) => {
  try {
    const query = await quizQueryForUser(req.user);
    const quizzes = await Quiz.find(query)
      .populate("course", "title category")
      .populate("createdBy", "name email")
      .sort({ createdAt: -1 });

    res.json({
      count: quizzes.length,
      quizzes
    });
  } catch (err) {
    res.status(500).json({
      message: err.message
    });
  }
});

router.get("/my/results", protect, async (req, res) => {
  try {
    const results = await QuizSubmission.find({
      student: req.user.id
    }).populate("quiz", "title");

    res.json({
      count: results.length,
      results
    });
  } catch (err) {
    res.status(500).json({
      message: err.message
    });
  }
});

router.put("/:id", protect, updateQuiz);
router.delete("/:id", protect, deleteQuiz);
router.post("/:id/questions", protect, addQuestion);
router.put("/:id/questions/:questionId", protect, updateQuestion);
router.delete("/:id/questions/:questionId", protect, deleteQuestion);

router.get("/:id", protect, async (req, res) => {
  try {
    const quiz = await Quiz.findById(req.params.id)
      .populate("course", "title category")
      .populate("createdBy", "name email");

    if (!quiz) {
      return res.status(404).json({
        message: "Quiz not found"
      });
    }

    res.json({ quiz });
  } catch (err) {
    res.status(500).json({
      message: err.message
    });
  }
});

router.post("/:id/submit", protect, async (req, res) => {
  try {
    const quiz = await Quiz.findById(req.params.id);

    if (!quiz) {
      return res.status(404).json({
        message: "Quiz not found"
      });
    }

    const attemptWindowMs = 12 * 60 * 60 * 1000;
    const attemptWindowStart = new Date(Date.now() - attemptWindowMs);

    const attempts = await QuizSubmission.countDocuments({
      student: req.user.id,
      quiz: quiz._id,
      createdAt: { $gte: attemptWindowStart }
    });

    if (attempts >= 3) {
      const firstRecentAttempt = await QuizSubmission.findOne({
        student: req.user.id,
        quiz: quiz._id,
        createdAt: { $gte: attemptWindowStart }
      }).sort({ createdAt: 1 });

      const nextAttemptAt = firstRecentAttempt
        ? new Date(firstRecentAttempt.createdAt.getTime() + attemptWindowMs)
        : new Date(Date.now() + attemptWindowMs);

      return res.status(429).json({
        message: "Maximum 3 attempts allowed in 12 hours. Please try again later.",
        attemptsAllowed: 3,
        windowHours: 12,
        nextAttemptAt
      });
    }

    let score = 0;

    quiz.questions.forEach((question, index) => {
      if (question.correctAnswer === req.body.answers[index]) {
        score++;
      }
    });

    const submission = new QuizSubmission({
      student: req.user.id,
      quiz: quiz._id,
      answers: req.body.answers,
      score
    });

    await submission.save();

    res.json({
      message: "Quiz submitted successfully",
      score,
      totalQuestions: quiz.questions.length
    });
  } catch (err) {
    res.status(500).json({
      message: err.message
    });
  }
});

module.exports = router;
