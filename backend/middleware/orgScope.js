/**
 * orgScope.js — reusable organisation-scoping helpers.
 *
 * Problem solved:
 *   Previously every controller repeated the same pattern:
 *     req.user.role === "super_admin" ? {} : { organizationId: req.user.orgId }
 *
 *   This file centralises that logic so controllers stay clean.
 *
 * Usage examples:
 *   const { orgQuery, orgId, assertSameOrg } = require("../middleware/orgScope");
 *
 *   // Build a Mongoose query filter scoped to the caller's org:
 *   const courses = await Course.find({ ...orgQuery(req), status: "active" });
 *
 *   // Get the caller's orgId as an ObjectId-compatible value (or null):
 *   const newDoc = await Course.create({ organizationId: orgId(req), ... });
 *
 *   // Throw 403 if a document belongs to a different org:
 *   assertSameOrg(req, course.organizationId);
 */

const { Types } = require("mongoose");

/**
 * orgQuery(req)
 * Returns a partial Mongoose filter object that scopes a query to the
 * caller's organization. super_admin gets an empty filter (sees everything).
 *
 * @param {import("express").Request} req
 * @returns {object} e.g. {} or { organizationId: "abc123" }
 */
function orgQuery(req) {
  if (req.user.role === "super_admin") return {};
  return { organizationId: req.user.orgId };
}

/**
 * orgId(req)
 * Returns the caller's orgId (string | null).
 * Use when creating new documents that need organizationId stamped on them.
 *
 * @param {import("express").Request} req
 * @returns {string|null}
 */
function orgId(req) {
  return req.user.orgId || null;
}

/**
 * assertSameOrg(req, documentOrgId)
 * Throws (returns) false if the document belongs to a different org.
 * Returns true when access is permitted.
 * super_admin always passes.
 *
 * Typical usage:
 *   if (!assertSameOrg(req, course.organizationId)) {
 *     return res.status(403).json({ message: "Cross-organization access denied" });
 *   }
 *
 * @param {import("express").Request} req
 * @param {*} documentOrgId — ObjectId or string from the document
 * @returns {boolean}
 */
function assertSameOrg(req, documentOrgId) {
  if (req.user.role === "super_admin") return true;
  if (!documentOrgId) return true; // document has no org — allow (e.g. super_admin-owned)
  return String(documentOrgId) === String(req.user.orgId);
}

/**
 * softDeleteFilter
 * Standard filter fragment that excludes archived records.
 * Merge into any query to hide soft-deleted documents.
 *
 * Usage:
 *   Course.find({ ...orgQuery(req), ...softDeleteFilter })
 *
 * @type {{ status: { $ne: string } }}
 */
const softDeleteFilter = { status: { $ne: "archived" } };

module.exports = { orgQuery, orgId, assertSameOrg, softDeleteFilter };
