const User = require("../models/User");
const { orgQuery, softDeleteFilter } = require("../middleware/orgScope");

function toPublicUser(user) {
  return {
    id:             user._id,
    name:           user.name,
    email:          user.email,
    role:           user.role,
    status:         user.status,
    organizationId: user.organizationId ? String(user.organizationId) : null
  };
}

// GET /api/users
// Returns active users scoped to the caller's organization.
// super_admin sees all orgs; everyone else sees only their own.
// Archived users are excluded — they're soft-deleted.
exports.getUsers = async (req, res) => {
  try {
    const users = await User.find({ ...orgQuery(req), ...softDeleteFilter })
      .select("-password")
      .sort({ role: 1, name: 1 });

    res.json({ count: users.length, users: users.map(toPublicUser) });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};
