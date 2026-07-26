const express = require("express");
const router = express.Router();
const { protect, authorizeRoles } = require("../middleware/authMiddleware");
const {
  listUsers, listPendingUsers, approveUser, suspendUser,
  activateUser, updateUserRole, deleteUser, createUser,
  listOrganizations, createOrganization, updateOrganization,
  archiveOrganization, getStats
} = require("../controllers/adminController");

const adminAuth      = [protect, authorizeRoles("admin", "super_admin")];
const superAdminAuth = [protect, authorizeRoles("super_admin")];

// Stats
router.get("/stats", adminAuth, getStats);

// User management
router.get("/users",              adminAuth, listUsers);
router.get("/users/pending",      adminAuth, listPendingUsers);
router.post("/users",             adminAuth, createUser);
router.post("/users/:id/approve", adminAuth, approveUser);
router.post("/users/:id/suspend", adminAuth, suspendUser);
router.post("/users/:id/activate",adminAuth, activateUser);
router.put("/users/:id/role",     adminAuth, updateUserRole);
router.delete("/users/:id",       adminAuth, deleteUser);       // soft-delete → archived

// Organization management (super_admin only)
router.get("/organizations",          superAdminAuth, listOrganizations);
router.post("/organizations",         superAdminAuth, createOrganization);
router.put("/organizations/:id",      superAdminAuth, updateOrganization);
router.delete("/organizations/:id",   superAdminAuth, archiveOrganization); // soft-delete

module.exports = router;
