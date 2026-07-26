const Assignment = require("../models/Assignment");
const AssignmentSubmission = require("../models/AssignmentSubmission");
const Course = require("../models/Course");

exports.createAssignment = async (req, res) => {
  try {
    if (req.user.role !== "teacher") {
      return res.status(403).json({ message: "Only teachers can create assignments" });
    }

    const { title, description, course, deadline, points } = req.body;

    const courseDoc = await Course.findById(course);

    if (!courseDoc) {
      return res.status(404).json({ message: "Course not found" });
    }

    if (courseDoc.teacher.toString() !== req.user.id) {
      return res.status(403).json({ message: "Not authorized for this course" });
    }

    const assignment = await Assignment.create({
      title,
      description,
      course,
      deadline,
      points,
      teacher: req.user.id
    });

    res.status(201).json({
      message: "Assignment created successfully",
      assignment
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.getAssignmentsByCourse = async (req, res) => {
  try {
    const assignments = await Assignment.find({ course: req.params.courseId })
      .populate("course", "title")
      .populate("teacher", "name email")
      .sort({ deadline: 1 });

    // For students, attach submission status
    let submittedIds = new Set();
    if (req.user.role === "student") {
      const subs = await AssignmentSubmission.find({
        student: req.user.id,
        assignment: { $in: assignments.map((a) => a._id) }
      }).select("assignment");
      submittedIds = new Set(subs.map((s) => s.assignment.toString()));
    }

    res.json({
      count: assignments.length,
      assignments: assignments.map((a) => ({
        ...a.toObject(),
        submitted: submittedIds.has(a._id.toString())
      }))
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.getAllAssignments = async (req, res) => {
  try {
    let query = {};

    if (req.user.role === "teacher") {
      query.teacher = req.user.id;
    }

    if (req.user.role === "student") {
      const courses = await Course.find({ students: req.user.id }).select("_id");
      query.course = { $in: courses.map((course) => course._id) };
    }

    const assignments = await Assignment.find(query)
      .populate("course", "title")
      .populate("teacher", "name email")
      .sort({ deadline: 1 });

    // For students, mark which ones they've submitted
    let submittedIds = new Set();
    if (req.user.role === "student") {
      const subs = await AssignmentSubmission.find({
        student: req.user.id,
        assignment: { $in: assignments.map((a) => a._id) }
      }).select("assignment");
      submittedIds = new Set(subs.map((s) => s.assignment.toString()));
    }

    res.json({
      count: assignments.length,
      assignments: assignments.map((a) => ({
        ...a.toObject(),
        submitted: submittedIds.has(a._id.toString())
      }))
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.getTeacherAssignments = async (req, res) => {
  try {
    const assignments = await Assignment.find({
      teacher: req.user.id
    }).populate("course", "title");

    res.json({
      count: assignments.length,
      assignments
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.updateAssignment = async (req, res) => {
  try {
    const assignment = await Assignment.findById(req.params.id);

    if (!assignment) {
      return res.status(404).json({ message: "Assignment not found" });
    }

    if (assignment.teacher.toString() !== req.user.id) {
      return res.status(403).json({ message: "Not authorized" });
    }

    // Use ?? for points to allow setting it to 0; use || only for strings
    if (req.body.title !== undefined) assignment.title = req.body.title || assignment.title;
    if (req.body.description !== undefined) assignment.description = req.body.description || assignment.description;
    if (req.body.deadline !== undefined) assignment.deadline = req.body.deadline || assignment.deadline;
    if (req.body.points !== undefined) assignment.points = req.body.points ?? assignment.points;

    const updatedAssignment = await assignment.save();

    res.json({
      message: "Assignment updated successfully",
      assignment: updatedAssignment
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.deleteAssignment = async (req, res) => {
  try {
    const assignment = await Assignment.findById(req.params.id);

    if (!assignment) {
      return res.status(404).json({ message: "Assignment not found" });
    }

    if (assignment.teacher.toString() !== req.user.id) {
      return res.status(403).json({ message: "Not authorized" });
    }

    await AssignmentSubmission.deleteMany({ assignment: assignment._id });
    await assignment.deleteOne();

    res.json({ message: "Assignment deleted successfully" });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// POST /api/assignments/:id/submit  — student submits an assignment
exports.submitAssignment = async (req, res) => {
  try {
    if (req.user.role !== "student") {
      return res.status(403).json({ message: "Only students can submit assignments" });
    }

    const assignment = await Assignment.findById(req.params.id);

    if (!assignment) {
      return res.status(404).json({ message: "Assignment not found" });
    }

    // Ensure the student is enrolled in the course
    const course = await Course.findOne({
      _id: assignment.course,
      students: req.user.id
    });

    if (!course) {
      return res.status(403).json({ message: "You are not enrolled in this course" });
    }

    // Upsert — idempotent, re-submitting just updates the note
    const submission = await AssignmentSubmission.findOneAndUpdate(
      { assignment: assignment._id, student: req.user.id },
      { note: req.body.note ?? "" },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );

    res.status(201).json({
      message: "Assignment submitted successfully",
      submission
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// GET /api/assignments/:id/submissions  — teacher views all submissions
exports.getSubmissionsForAssignment = async (req, res) => {
  try {
    if (req.user.role !== "teacher") {
      return res.status(403).json({ message: "Only teachers can view submissions" });
    }

    const assignment = await Assignment.findById(req.params.id);

    if (!assignment) {
      return res.status(404).json({ message: "Assignment not found" });
    }

    if (assignment.teacher.toString() !== req.user.id) {
      return res.status(403).json({ message: "Not authorized" });
    }

    const submissions = await AssignmentSubmission.find({ assignment: assignment._id })
      .populate("student", "name email")
      .sort({ createdAt: -1 });

    res.json({
      count: submissions.length,
      submissions
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};
