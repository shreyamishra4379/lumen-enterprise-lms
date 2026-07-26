const mongoose = require("mongoose");

/**
 * User — unified user collection for all roles.
 *
 * Changes from previous version:
 *  - Renamed field `organization` → `organizationId` to be explicit and match
 *    the naming convention used in the rest of the codebase and API responses.
 *    The old field name `organization` caused confusion because it looked like
 *    a populated sub-document rather than an ObjectId reference.
 *  - Added `Super Admin` role label to comments; enum was already "super_admin"
 *  - Added compound index `{ organizationId, role }` — the most common query
 *    pattern is "give me all teachers in org X"
 *  - Added compound index `{ organizationId, status }` — used by admin approval
 *    flow: "give me all pending users in org X"
 *  - Added index `{ email: 1 }` — email is already `unique: true` so Mongoose
 *    creates an index automatically; documenting it here for clarity
 *  - `timestamps: true` already present; kept as-is
 *
 * Student model (models/Student.js) is retired. All users live here.
 * A migration script (scripts/migrateStudents.js) copies any lingering
 * Student documents into this collection if needed.
 */
const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true
    },

    email: {
      type: String,
      required: true,
      unique: true,      // creates an index automatically
      lowercase: true,
      trim: true
    },

    password: {
      type: String,
      required: true
    },

    /**
     * Roles:
     *  super_admin — platform-level, no org
     *  admin       — organization admin
     *  teacher     — creates courses, assignments, quizzes
     *  student     — enrolls in courses, submits work
     *  pending     — just registered, awaiting admin approval
     */
    role: {
      type: String,
      enum: ["super_admin", "admin", "teacher", "student", "pending"],
      default: "pending"
    },

    /**
     * Status:
     *  pending   — account created, not yet approved
     *  active    — approved and can log in
     *  suspended — access blocked by admin
     *  archived  — soft-deleted; excluded from all normal listings
     */
    status: {
      type: String,
      enum: ["active", "pending", "suspended", "archived"],
      default: "pending"
    },

    // Reference to the Organization this user belongs to.
    // null for super_admin users who are platform-level.
    organizationId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Organization",
      default: null
    }
  },
  {
    timestamps: true   // createdAt + updatedAt
  }
);

// Compound indexes for the most common admin queries
userSchema.index({ organizationId: 1, role: 1 });
userSchema.index({ organizationId: 1, status: 1 });

module.exports = mongoose.model("User", userSchema);
