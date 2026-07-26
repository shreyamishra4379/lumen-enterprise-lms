const Department = require("../models/Department");
const { orgQuery, orgId, assertSameOrg, softDeleteFilter } = require("../middleware/orgScope");

// ── GET /api/departments ──────────────────────────────────────────────────────
exports.listDepartments = async (req, res) => {
  try {
    const departments = await Department.find({
      ...orgQuery(req),
      ...softDeleteFilter
    })
      .populate("hod", "name email")
      .sort({ name: 1 });

    res.json({ count: departments.length, departments });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// ── GET /api/departments/:id ──────────────────────────────────────────────────
exports.getDepartment = async (req, res) => {
  try {
    const dept = await Department.findById(req.params.id).populate("hod", "name email");
    if (!dept || dept.status === "archived") {
      return res.status(404).json({ message: "Department not found" });
    }
    if (!assertSameOrg(req, dept.organizationId)) {
      return res.status(403).json({ message: "Cross-organization access denied" });
    }
    res.json({ department: dept });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// ── POST /api/departments ─────────────────────────────────────────────────────
exports.createDepartment = async (req, res) => {
  try {
    const { name, code, description, hod } = req.body;

    if (!name || !code) {
      return res.status(400).json({ message: "Name and code are required" });
    }

    const currentOrgId = orgId(req);
    if (!currentOrgId) {
      return res.status(400).json({ message: "No organization associated with your account" });
    }

    // code must be unique within the org
    const exists = await Department.findOne({
      organizationId: currentOrgId,
      code: code.trim().toUpperCase()
    });
    if (exists) {
      return res.status(400).json({ message: "A department with this code already exists in your organization" });
    }

    const dept = await Department.create({
      organizationId: currentOrgId,
      name: name.trim(),
      code: code.trim().toUpperCase(),
      description: description ?? "",
      hod: hod || null,
      status: "active"
    });

    res.status(201).json({ message: "Department created", department: dept });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// ── PUT /api/departments/:id ──────────────────────────────────────────────────
exports.updateDepartment = async (req, res) => {
  try {
    const dept = await Department.findById(req.params.id);
    if (!dept || dept.status === "archived") {
      return res.status(404).json({ message: "Department not found" });
    }
    if (!assertSameOrg(req, dept.organizationId)) {
      return res.status(403).json({ message: "Cross-organization access denied" });
    }

    const { name, code, description, hod, status } = req.body;

    if (name        !== undefined) dept.name        = name.trim();
    if (description !== undefined) dept.description = description;
    if (hod         !== undefined) dept.hod         = hod || null;

    // Allow status changes to active/suspended but not archived via this endpoint
    if (status !== undefined && ["active", "suspended"].includes(status)) {
      dept.status = status;
    }

    // If code changes, verify uniqueness within the org
    if (code !== undefined && code.trim().toUpperCase() !== dept.code) {
      const newCode = code.trim().toUpperCase();
      const conflict = await Department.findOne({
        organizationId: dept.organizationId,
        code: newCode,
        _id: { $ne: dept._id }
      });
      if (conflict) {
        return res.status(400).json({ message: "A department with this code already exists" });
      }
      dept.code = newCode;
    }

    await dept.save();
    res.json({ message: "Department updated", department: dept });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// ── DELETE /api/departments/:id — SOFT DELETE ────────────────────────────────
exports.archiveDepartment = async (req, res) => {
  try {
    const dept = await Department.findById(req.params.id);
    if (!dept || dept.status === "archived") {
      return res.status(404).json({ message: "Department not found" });
    }
    if (!assertSameOrg(req, dept.organizationId)) {
      return res.status(403).json({ message: "Cross-organization access denied" });
    }

    dept.status = "archived";
    await dept.save();

    res.json({ message: "Department archived (soft-deleted)" });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};
