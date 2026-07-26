const mongoose = require("mongoose");

/**
 * Course
 *
 * Phase 2 additions (no existing field removed):
 *  - departmentId  — optional ObjectId → Department.
 *    Optional (not required) so existing courses without a department
 *    remain valid. New courses should always supply it.
 *  - status        — "active" | "archived".
 *    "archived" replaces hard-delete; existing queries that don't filter
 *    by status continue to work unchanged. Controllers that list courses
 *    now add { status: { $ne: "archived" } } by default.
 */
const courseSchema = new mongoose.Schema(
  {
    title: {
      type: String, required: true, trim: true, minlength: 3, maxlength: 100
    },
    description: {
      type: String, required: true, trim: true, minlength: 10, maxlength: 1000
    },
    category:  { type: String, default: "General", trim: true },
    color:     { type: String, default: "from-violet-500 to-indigo-600" },
    lessons:   { type: Number, default: 0, min: 0 },
    progress:  { type: Number, default: 0, min: 0, max: 100 },

    teacher: {
      type: mongoose.Schema.Types.ObjectId, ref: "User", required: true
    },
    students: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }],

    organizationId: {
      type: mongoose.Schema.Types.ObjectId, ref: "Organization", required: true
    },

    // Optional — link to a Department inside the same org
    departmentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Department",
      default: null
    },

    // Soft-delete: "archived" courses are hidden from listings but never removed
    status: {
      type: String,
      enum: ["active", "archived"],
      default: "active"
    }
  },
  { timestamps: true }
);

courseSchema.index({ organizationId: 1, teacher: 1, status: 1 });
courseSchema.index({ organizationId: 1, students: 1 });
courseSchema.index({ organizationId: 1, departmentId: 1, status: 1 });

module.exports = mongoose.model("Course", courseSchema);
