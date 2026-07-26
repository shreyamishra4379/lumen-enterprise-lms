const mongoose = require("mongoose");

/**
 * Department — academic/administrative unit inside an Organization.
 *
 * Every course belongs to one Department (and transitively one Organization).
 * Departments are soft-deleted (status: "archived") rather than hard-deleted.
 *
 * Fields
 * ──────
 *  organizationId — required; the tenant this department belongs to
 *  name           — e.g. "Computer Science", "Mathematics"
 *  code           — short identifier, unique within the org, e.g. "CS", "MATH"
 *  description    — optional long description
 *  hod            — Head of Department — ref to a User (teacher/admin)
 *  status         — active | suspended | archived (soft-delete)
 */
const departmentSchema = new mongoose.Schema(
  {
    organizationId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Organization",
      required: true
    },

    name: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
      maxlength: 100
    },

    // Short code, unique per organization (not globally)
    code: {
      type: String,
      required: true,
      uppercase: true,
      trim: true,
      minlength: 1,
      maxlength: 20
    },

    description: {
      type: String,
      default: "",
      maxlength: 500,
      trim: true
    },

    // Head of Department — nullable (department can exist before a HoD is assigned)
    hod: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null
    },

    // active | suspended | archived
    // "archived" = soft-deleted; filtered out of normal listings
    status: {
      type: String,
      enum: ["active", "suspended", "archived"],
      default: "active"
    }
  },
  { timestamps: true }
);

// (organizationId + code) must be unique — two orgs can both have "CS"
departmentSchema.index({ organizationId: 1, code: 1 }, { unique: true });

// Fast lookup of all departments in an org
departmentSchema.index({ organizationId: 1, status: 1 });

module.exports = mongoose.model("Department", departmentSchema);
