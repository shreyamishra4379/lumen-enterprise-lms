const Quiz = require("../models/quizModel");
const Course = require("../models/Course");

// ✅ CREATE QUIZ
exports.createQuiz = async (req, res) => {
  try {
    if (req.user.role !== "teacher") {
      return res.status(403).json({ message: "Only teachers can create quizzes" });
    }

    const { title, course, questions } = req.body;

    if (!title || !course || !Array.isArray(questions) || questions.length === 0) {
      return res.status(400).json({ message: "Title, course and at least one question are required" });
    }

    const courseDoc = await Course.findById(course);

    if (!courseDoc) {
      return res.status(404).json({ message: "Course not found" });
    }

    if (courseDoc.teacher.toString() !== req.user.id) {
      return res.status(403).json({ message: "Not authorized for this course" });
    }

    const quiz = await Quiz.create({
      title,
      course,
      questions,
      createdBy: req.user.id
    });

    res.status(201).json(quiz);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// ✅ GET QUIZ BY COURSE
exports.getQuizzesByCourse = async (req, res) => {
  try {
    const quizzes = await Quiz.find({ course: req.params.courseId })
      .populate("course", "title category")
      .populate("createdBy", "name email role")
      .sort({ createdAt: -1 });
    res.json(quizzes);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// ✅ GET SINGLE QUIZ
exports.getQuizById = async (req, res) => {
  try {
    const quiz = await Quiz.findById(req.params.id);
    res.json(quiz);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// ✅ UPDATE QUIZ
exports.updateQuiz = async (req, res) => {
  try {
    const quiz = await Quiz.findById(req.params.id);

    if (!quiz) {
      return res.status(404).json({ message: "Quiz not found" });
    }

    if (quiz.createdBy.toString() !== req.user.id) {
      return res.status(403).json({ message: "Unauthorized" });
    }

    Object.assign(quiz, req.body);
    const updatedQuiz = await quiz.save();

    res.json(updatedQuiz);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// ✅ DELETE QUIZ
exports.deleteQuiz = async (req, res) => {
  try {
    const quiz = await Quiz.findById(req.params.id);

    if (!quiz) {
      return res.status(404).json({ message: "Quiz not found" });
    }

    if (quiz.createdBy.toString() !== req.user.id) {
      return res.status(403).json({ message: "Unauthorized" });
    }

    await quiz.deleteOne();
    res.json({ message: "Quiz deleted successfully" });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

//question crud

exports.addQuestion = async (req, res) => {
  try {
    const { question, options, correctAnswer } = req.body;

    const quiz = await Quiz.findById(req.params.id);

    if (!quiz) {
      return res.status(404).json({ message: "Quiz not found" });
    }

    // 🔒 Authorization
    if (quiz.createdBy.toString() !== req.user.id) {
      return res.status(403).json({ message: "Unauthorized" });
    }

    quiz.questions.push({
      question,
      options,
      correctAnswer
    });

    await quiz.save();

    res.status(201).json(quiz);

  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};
exports.updateQuestion = async (req, res) => {
  try {
    const { question, options, correctAnswer } = req.body;

    const quiz = await Quiz.findById(req.params.id);

    if (!quiz) {
      return res.status(404).json({ message: "Quiz not found" });
    }

    if (quiz.createdBy.toString() !== req.user.id) {
      return res.status(403).json({ message: "Unauthorized" });
    }

    const q = quiz.questions.id(req.params.questionId);

    if (!q) {
      return res.status(404).json({ message: "Question not found" });
    }

    if (question) q.question = question;
    if (options) q.options = options;
    if (correctAnswer !== undefined) q.correctAnswer = correctAnswer;

    await quiz.save();

    res.json(quiz);

  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};
exports.deleteQuestion = async (req, res) => {
  try {
    const quiz = await Quiz.findById(req.params.id);

    if (!quiz) {
      return res.status(404).json({ message: "Quiz not found" });
    }

    if (quiz.createdBy.toString() !== req.user.id) {
      return res.status(403).json({ message: "Unauthorized" });
    }

    const q = quiz.questions.id(req.params.questionId);

    if (!q) {
      return res.status(404).json({ message: "Question not found" });
    }

    q.deleteOne();

    await quiz.save();

    res.json({ message: "Question deleted", quiz });

  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};
