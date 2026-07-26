const mongoose = require("mongoose");

/**
 * Organization — top-level tenant.
 *
 * Phase 2 additions (no field removed):
 *  - settings sub-document: themeColor, language, timezone,
 *    academicYear, currentSemester
 *  - status enum extended with "archived" for soft-delete support
 */
const organizationSchema = new mongoose.Schema(
  {
    name: {
      type: String, required: true, trim: true, minlength: 2, maxlength: 100
    },
    code: {
      type: String, required: true, unique: true,
      uppercase: true, trim: true, minlength: 3, maxlength: 20
    },
    logo:        { type: String, default: null, trim: true },
    domain:      { type: String, default: null, lowercase: true, trim: true },
    description: { type: String, default: "", maxlength: 500, trim: true },

    // active | suspended | trial | archived
    // "archived" is the soft-delete state — org is hidden from all listings
    status: {
      type: String,
      enum: ["active", "suspended", "trial", "archived"],
      default: "active"
    },

    // ── Organization-level settings (Phase 2) ─────────────────────────────
    settings: {
      // Primary brand colour used in the UI (hex or CSS value)
      themeColor:      { type: String, default: "#4F46E5", trim: true },

      // BCP-47 locale code e.g. "en-US", "ar", "fr"
      language:        { type: String, default: "en", trim: true },

      // IANA timezone string e.g. "Asia/Kolkata", "America/New_York"
      timezone:        { type: String, default: "UTC", trim: true },

      // Human-readable academic year label e.g. "2025-2026"
      academicYear:    { type: String, default: "", trim: true },

      // Current semester label e.g. "Fall 2025", "Semester 1"
      currentSemester: { type: String, default: "", trim: true }
    }
  },
  { timestamps: true }
);

organizationSchema.index({ domain: 1 }, { sparse: true });
organizationSchema.index({ name: "text", description: "text" });

module.exports = mongoose.model("Organization", organizationSchema);
