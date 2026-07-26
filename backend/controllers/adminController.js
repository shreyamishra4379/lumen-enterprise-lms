const User = require("../models/User");
const Organization = require("../models/Organization");
const bcrypt = require("bcryptjs");
const { orgQuery, orgId, assertSameOrg, softDeleteFilter } = require("../middleware/orgScope");

function publicUser(user) {
  return {
    id:             user._id,
    name:           user.name,
    email:          user.email,
    role:           user.role,
    status:         user.status,
    organizationId: user.organizationId ? String(user.organizationId) : null,
    createdAt:      user.createdAt
  };
}

// ── GET /api/admin/users ──────────────────────────────────────────────────────
exports.listUsers = async (req, res) => {
  try {
    const users = await User.find({ ...orgQuery(req), ...softDeleteFilter })
      .select("-password")
      .sort({ createdAt: -1 });
    res.json({ count: users.length, users: users.map(publicUser) });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// ── GET /api/admin/users/pending ──────────────────────────────────────────────
exports.listPendingUsers = async (req, res) => {
  try {
    const users = await User.find({ ...orgQuery(req), status: "pending" })
      .select("-password")
      .sort({ createdAt: -1 });
    res.json({ count: users.length, users: users.map(publicUser) });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// ── POST /api/admin/users/:id/approve ─────────────────────────────────────────
exports.approveUser = async (req, res) => {
  try {
    const { role } = req.body;
    const allowed = req.user.role === "super_admin"
      ? ["student", "teacher", "admin"]
      : ["student", "teacher"];

    if (!allowed.includes(role)) {
      return res.status(400).json({ message: `Allowed roles: ${allowed.join(", ")}` });
    }

    const user = await User.findById(req.params.id);
    if (!user || user.status === "archived") {
      return res.status(404).json({ message: "User not found" });
    }
    if (!assertSameOrg(req, user.organizationId)) {
      return res.status(403).json({ message: "Cross-organization access denied" });
    }

    user.role   = role;
    user.status = "active";
    await user.save();
    res.json({ message: `User approved as ${role}`, user: publicUser(user) });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// ── POST /api/admin/users/:id/suspend ─────────────────────────────────────────
exports.suspendUser = async (req, res) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user || user.status === "archived") {
      return res.status(404).json({ message: "User not found" });
    }
    if (!assertSameOrg(req, user.organizationId)) {
      return res.status(403).json({ message: "Cross-organization access denied" });
    }
    if (user.role === "super_admin") {
      return res.status(403).json({ message: "Cannot suspend a super admin" });
    }

    user.status = "suspended";
    await user.save();
    res.json({ message: "User suspended", user: publicUser(user) });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// ── POST /api/admin/users/:id/activate ────────────────────────────────────────
exports.activateUser = async (req, res) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user || user.status === "archived") {
      return res.status(404).json({ message: "User not found" });
    }
    if (!assertSameOrg(req, user.organizationId)) {
      return res.status(403).json({ message: "Cross-organization access denied" });
    }

    user.status = "active";
    await user.save();
    res.json({ message: "User activated", user: publicUser(user) });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// ── PUT /api/admin/users/:id/role ─────────────────────────────────────────────
exports.updateUserRole = async (req, res) => {
  try {
    const { role } = req.body;
    const allowed = req.user.role === "super_admin"
      ? ["student", "teacher", "admin"]
      : ["student", "teacher"];

    if (!allowed.includes(role)) {
      return res.status(400).json({ message: `Allowed roles: ${allowed.join(", ")}` });
    }

    const user = await User.findById(req.params.id);
    if (!user || user.status === "archived") {
      return res.status(404).json({ message: "User not found" });
    }
    if (!assertSameOrg(req, user.organizationId)) {
      return res.status(403).json({ message: "Cross-organization access denied" });
    }

    user.role = role;
    await user.save();
    res.json({ message: "Role updated", user: publicUser(user) });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// ── DELETE /api/admin/users/:id  — SOFT DELETE ────────────────────────────────
exports.deleteUser = async (req, res) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user || user.status === "archived") {
      return res.status(404).json({ message: "User not found" });
    }
    if (!assertSameOrg(req, user.organizationId)) {
      return res.status(403).json({ message: "Cross-organization access denied" });
    }
    if (user.role === "super_admin") {
      return res.status(403).json({ message: "Cannot delete a super admin" });
    }

    user.status = "archived";
    await user.save();
    res.json({ message: "User archived (soft-deleted)" });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// ── POST /api/admin/users — create user directly ──────────────────────────────
exports.createUser = async (req, res) => {
  try {
    const { name, email, password, role } = req.body;
    const allowed = req.user.role === "super_admin"
      ? ["student", "teacher", "admin"]
      : ["student", "teacher"];

    if (!allowed.includes(role)) {
      return res.status(400).json({ message: `Allowed roles: ${allowed.join(", ")}` });
    }
    if (!name || !email || !password) {
      return res.status(400).json({ message: "Name, email and password are required" });
    }

    const exists = await User.findOne({ email: email.toLowerCase().trim() });
    if (exists) return res.status(400).json({ message: "Email already in use" });

    const hashed = await bcrypt.hash(password, 10);
    const user = await User.create({
      name:           name.trim(),
      email:          email.toLowerCase().trim(),
      password:       hashed,
      role,
      status:         "active",
      organizationId: orgId(req)
    });

    res.status(201).json({ message: "User created", user: publicUser(user) });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// ── GET /api/admin/organizations  (super_admin) ───────────────────────────────
exports.listOrganizations = async (req, res) => {
  try {
    // Exclude archived organizations from the main listing
    const orgs = await Organization.find({ status: { $ne: "archived" } })
      .sort({ createdAt: -1 });
    res.json({ count: orgs.length, organizations: orgs });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// ── POST /api/admin/organizations  (super_admin) ──────────────────────────────
exports.createOrganization = async (req, res) => {
  try {
    const { name, code, description, logo, domain, settings } = req.body;
    if (!name || !code) {
      return res.status(400).json({ message: "Name and code are required" });
    }

    const exists = await Organization.findOne({ code: code.trim().toUpperCase() });
    if (exists) return res.status(400).json({ message: "Organization code already exists" });

    const org = await Organization.create({
      name:        name.trim(),
      code:        code.trim().toUpperCase(),
      description: description ?? "",
      logo:        logo    ?? null,
      domain:      domain  ? domain.toLowerCase().trim() : null,
      status:      "active",
      settings:    settings ?? {}
    });

    res.status(201).json({ message: "Organization created", organization: org });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// ── PUT /api/admin/organizations/:id  (super_admin) ───────────────────────────
exports.updateOrganization = async (req, res) => {
  try {
    const org = await Organization.findById(req.params.id);
    if (!org || org.status === "archived") {
      return res.status(404).json({ message: "Organization not found" });
    }

    const { name, description, logo, domain, status, settings } = req.body;

    if (name        !== undefined) org.name        = name.trim();
    if (description !== undefined) org.description = description;
    if (logo        !== undefined) org.logo        = logo;
    if (domain      !== undefined) org.domain      = domain ? domain.toLowerCase().trim() : null;
    if (status      !== undefined) org.status      = status;

    // Merge settings fields individually so a partial update doesn't wipe others
    if (settings && typeof settings === "object") {
      org.settings = { ...org.settings?.toObject?.() ?? org.settings, ...settings };
    }

    await org.save();
    res.json({ message: "Organization updated", organization: org });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// ── DELETE /api/admin/organizations/:id  — SOFT DELETE  (super_admin) ─────────
exports.archiveOrganization = async (req, res) => {
  try {
    const org = await Organization.findById(req.params.id);
    if (!org || org.status === "archived") {
      return res.status(404).json({ message: "Organization not found" });
    }

    org.status = "archived";
    await org.save();
    res.json({ message: "Organization archived (soft-deleted)" });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// ── GET /api/admin/stats ──────────────────────────────────────────────────────
exports.getStats = async (req, res) => {
  try {
    const f = orgQuery(req);
    // Exclude archived users from stats
    const base = { ...f, status: { $ne: "archived" } };

    const [total, pending, active, suspended, teachers, students] = await Promise.all([
      User.countDocuments(base),
      User.countDocuments({ ...f, status: "pending" }),
      User.countDocuments({ ...f, status: "active" }),
      User.countDocuments({ ...f, status: "suspended" }),
      User.countDocuments({ ...base, role: "teacher" }),
      User.countDocuments({ ...base, role: "student" })
    ]);

    res.json({ total, pending, active, suspended, teachers, students });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};
