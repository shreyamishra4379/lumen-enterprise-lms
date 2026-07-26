const mongoose = require("mongoose");
const Course = require("../models/Course");
const { orgQuery, orgId, assertSameOrg, softDeleteFilter } = require("../middleware/orgScope");

// Shared populate options
const POPULATE = [
  { path: "teacher",      select: "name email" },
  { path: "students",     select: "name email" },
  { path: "departmentId", select: "name code" }
];

exports.createCourse = async (req, res) => {
  try {
    if (req.user.role !== "teacher") {
      return res.status(403).json({ message: "Only teachers can create courses" });
    }

    let { title, description, category, color, lessons, departmentId } = req.body;

    if (!title || !description) {
      return res.status(400).json({ message: "Title and description are required" });
    }
    title       = title.trim();
    description = description.trim();

    if (title.length < 3 || title.length > 100) {
      return res.status(400).json({ message: "Title must be between 3 and 100 characters" });
    }
    if (description.length < 10 || description.length > 1000) {
      return res.status(400).json({ message: "Description must be between 10 and 1000 characters" });
    }

    const duplicate = await Course.findOne({
      teacher: req.user.id,
      title: { $regex: new RegExp(`^${title}$`, "i") },
      ...softDeleteFilter
    });
    if (duplicate) {
      return res.status(400).json({ message: "You already have a course with this title" });
    }

    const course = await Course.create({
      title, description, category, color, lessons,
      teacher:        req.user.id,
      organizationId: orgId(req),
      departmentId:   departmentId || null,
      status:         "active"
    });

    res.status(201).json({ message: "Course created successfully", course });
  } catch (error) {
    res.status(500).json({ message: "Server error" });
  }
};

exports.getTeacherCourses = async (req, res) => {
  try {
    if (req.user.role !== "teacher") {
      return res.status(403).json({ message: "Only teachers can view their courses" });
    }
    const courses = await Course.find({ teacher: req.user.id, ...softDeleteFilter })
      .populate(POPULATE);
    res.json({ count: courses.length, courses });
  } catch (error) {
    res.status(500).json({ message: "Server error" });
  }
};

exports.getAllCourses = async (req, res) => {
  try {
    const courses = await Course.find({ ...orgQuery(req), ...softDeleteFilter })
      .populate(POPULATE);
    res.json({ count: courses.length, courses });
  } catch (error) {
    res.status(500).json({ message: "Server error" });
  }
};

exports.getCourseById = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: "Invalid course id" });
    }
    const course = await Course.findOne({
      _id: req.params.id,
      ...softDeleteFilter
    }).populate(POPULATE);

    if (!course) return res.status(404).json({ message: "Course not found" });
    if (!assertSameOrg(req, course.organizationId)) {
      return res.status(403).json({ message: "Cross-organization access denied" });
    }
    res.json({ course });
  } catch (error) {
    res.status(500).json({ message: "Server error" });
  }
};

exports.enrollCourse = async (req, res) => {
  try {
    if (req.user.role !== "student") {
      return res.status(403).json({ message: "Only students can enroll" });
    }
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: "Invalid course id" });
    }

    const course = await Course.findOne({ _id: req.params.id, ...softDeleteFilter });
    if (!course) return res.status(404).json({ message: "Course not found" });
    if (!assertSameOrg(req, course.organizationId)) {
      return res.status(403).json({ message: "Cross-organization access denied" });
    }

    if (course.students.some(id => id.toString() === req.user.id)) {
      return res.status(400).json({ message: "Already enrolled in this course" });
    }

    course.students.push(req.user.id);
    await course.save();

    const updated = await Course.findById(course._id).populate(POPULATE);
    res.json({ message: "Enrolled successfully", course: updated });
  } catch (error) {
    res.status(500).json({ message: "Server error" });
  }
};

exports.unenrollCourse = async (req, res) => {
  try {
    if (req.user.role !== "student") {
      return res.status(403).json({ message: "Only students can unenroll" });
    }
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: "Invalid course id" });
    }

    const course = await Course.findOne({ _id: req.params.id, ...softDeleteFilter });
    if (!course) return res.status(404).json({ message: "Course not found" });

    if (!course.students.some(id => id.toString() === req.user.id)) {
      return res.status(400).json({ message: "You are not enrolled in this course" });
    }

    course.students = course.students.filter(id => id.toString() !== req.user.id);
    await course.save();
    res.json({ message: "Unenrolled successfully" });
  } catch (error) {
    res.status(500).json({ message: "Server error" });
  }
};

exports.getEnrolledCourses = async (req, res) => {
  try {
    if (req.user.role !== "student") {
      return res.status(403).json({ message: "Only students can view enrolled courses" });
    }
    const courses = await Course.find({
      students: req.user.id, ...softDeleteFilter
    }).populate(POPULATE);
    res.json({ count: courses.length, courses });
  } catch (error) {
    res.status(500).json({ message: "Server error" });
  }
};

exports.updateCourse = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: "Invalid course id" });
    }
    const course = await Course.findOne({ _id: req.params.id, ...softDeleteFilter });
    if (!course) return res.status(404).json({ message: "Course not found" });

    if (req.user.role !== "teacher" || course.teacher.toString() !== req.user.id) {
      return res.status(403).json({ message: "Not authorized" });
    }

    let { title, description, category, color, lessons, departmentId } = req.body;

    if (title !== undefined) {
      title = title.trim();
      if (title.length < 3 || title.length > 100) {
        return res.status(400).json({ message: "Title must be between 3 and 100 characters" });
      }
      const conflict = await Course.findOne({
        _id: { $ne: course._id }, teacher: req.user.id,
        title: { $regex: new RegExp(`^${title}$`, "i") }, ...softDeleteFilter
      });
      if (conflict) return res.status(400).json({ message: "You already have a course with this title" });
      course.title = title;
    }

    if (description !== undefined) {
      description = description.trim();
      if (description.length < 10 || description.length > 1000) {
        return res.status(400).json({ message: "Description must be between 10 and 1000 characters" });
      }
      course.description = description;
    }

    if (category     !== undefined) course.category     = category;
    if (color        !== undefined) course.color        = color;
    if (lessons      !== undefined) course.lessons      = lessons;
    if (departmentId !== undefined) course.departmentId = departmentId || null;

    const updated = await course.save();
    res.json({ message: "Course updated successfully", course: updated });
  } catch (error) {
    res.status(500).json({ message: "Server error" });
  }
};

// SOFT DELETE — archives the course instead of removing it
exports.deleteCourse = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: "Invalid course id" });
    }
    const course = await Course.findOne({ _id: req.params.id, ...softDeleteFilter });
    if (!course) return res.status(404).json({ message: "Course not found" });

    if (req.user.role !== "teacher" || course.teacher.toString() !== req.user.id) {
      return res.status(403).json({ message: "Not authorized" });
    }

    course.status = "archived";
    await course.save();
    res.json({ message: "Course archived (soft-deleted)" });
  } catch (error) {
    res.status(500).json({ message: "Server error" });
  }
};

exports.createMultipleCourses = async (req, res) => {
  try {
    if (req.user.role !== "teacher") {
      return res.status(403).json({ message: "Only teachers can create courses" });
    }
    const courses = req.body;
    if (!Array.isArray(courses) || courses.length === 0) {
      return res.status(400).json({ message: "Invalid data format" });
    }

    const formatted = courses.map(c => {
      if (!c.title || !c.description) throw new Error("Each course must have title and description");
      return {
        title:          c.title.trim(),
        description:    c.description.trim(),
        category:       c.category,
        color:          c.color,
        lessons:        c.lessons,
        teacher:        req.user.id,
        organizationId: orgId(req),
        departmentId:   c.departmentId || null,
        status:         "active"
      };
    });

    const created = await Course.insertMany(formatted);
    res.status(201).json({ message: "Courses created successfully", count: created.length, courses: created });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
