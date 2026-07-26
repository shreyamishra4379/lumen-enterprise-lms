const express = require("express");
const router = express.Router();

const {
  createCourse,
  createMultipleCourses,
  getTeacherCourses,
  updateCourse,
  deleteCourse,
  getAllCourses,
  getCourseById,
  enrollCourse,
  getEnrolledCourses,
  unenrollCourse
} = require("../controllers/courseController");

const { protect } = require("../middleware/authMiddleware");

// teacher routes
router.post("/create", protect, createCourse);
router.post("/bulk-create", protect, createMultipleCourses);
router.get("/my-courses", protect, getTeacherCourses);

// student/common routes
router.get("/", protect, getAllCourses);
router.get("/enrolled", protect, getEnrolledCourses);
router.get("/:id", protect, getCourseById);
router.post("/:id/enroll", protect, enrollCourse);
router.post("/:id/unenroll", protect, unenrollCourse);

// teacher manage routes
router.put("/:id", protect, updateCourse);
router.delete("/:id", protect, deleteCourse);

module.exports = router;
