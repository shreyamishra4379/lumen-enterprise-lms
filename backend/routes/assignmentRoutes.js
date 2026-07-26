const express = require("express");
const router = express.Router();

const {
  createAssignment,
  getAllAssignments,
  getAssignmentsByCourse,
  getTeacherAssignments,
  updateAssignment,
  deleteAssignment,
  submitAssignment,
  getSubmissionsForAssignment
} = require("../controllers/assignmentController");

const { protect } = require("../middleware/authMiddleware");

router.post("/create", protect, createAssignment);
router.get("/", protect, getAllAssignments);
router.get("/course/:courseId", protect, getAssignmentsByCourse);
router.get("/my-assignments", protect, getTeacherAssignments);
router.put("/:id", protect, updateAssignment);
router.delete("/:id", protect, deleteAssignment);

// Student: submit an assignment
router.post("/:id/submit", protect, submitAssignment);

// Teacher: view submissions for an assignment
router.get("/:id/submissions", protect, getSubmissionsForAssignment);

module.exports = router;
