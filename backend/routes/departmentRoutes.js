const express = require("express");
const router = express.Router();
const { protect, authorizeRoles } = require("../middleware/authMiddleware");
const {
  listDepartments,
  getDepartment,
  createDepartment,
  updateDepartment,
  archiveDepartment
} = require("../controllers/departmentController");

// Anyone authenticated can list/view departments in their org
router.get("/",    protect, listDepartments);
router.get("/:id", protect, getDepartment);

// Only admin/super_admin can create, update, archive departments
const adminOnly = [protect, authorizeRoles("admin", "super_admin")];
router.post("/",       adminOnly, createDepartment);
router.put("/:id",     adminOnly, updateDepartment);
router.delete("/:id",  adminOnly, archiveDepartment);

module.exports = router;
