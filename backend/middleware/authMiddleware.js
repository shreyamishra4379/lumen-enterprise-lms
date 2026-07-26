const jwt = require("jsonwebtoken");

/**
 * protect — verifies JWT and attaches req.user = { id, role, status, orgId }
 */
const protect = (req, res, next) => {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return res.status(401).json({ message: "No token provided" });
  }

  try {
    const token = authHeader.split(" ")[1];
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    req.user = {
      id: decoded.id,
      role: decoded.role,
      status: decoded.status,
      orgId: decoded.orgId || null
    };

    // Block suspended or still-pending users from accessing protected routes
    if (req.user.status === "suspended") {
      return res.status(403).json({ message: "Your account has been suspended." });
    }
    if (req.user.status === "pending") {
      return res.status(403).json({ message: "Your account is pending approval by an admin." });
    }

    next();
  } catch (error) {
    res.status(401).json({ message: "Invalid or expired token" });
  }
};

/**
 * authorizeRoles(...roles) — role-gate middleware factory
 * Usage: router.post("/", protect, authorizeRoles("teacher", "admin"), handler)
 */
const authorizeRoles = (...roles) => {
  return (req, res, next) => {
    if (!roles.includes(req.user.role)) {
      return res.status(403).json({
        message: `Access denied. Required role: ${roles.join(" or ")}.`
      });
    }
    next();
  };
};

/**
 * sameOrg — ensures the acting user belongs to the same org as the target resource.
 * Attach the target org to req.targetOrgId before using this middleware.
 */
const sameOrg = (req, res, next) => {
  if (req.user.role === "super_admin") return next(); // super admin bypasses org checks
  if (!req.targetOrgId) return next(); // no org context set — skip
  if (String(req.user.orgId) !== String(req.targetOrgId)) {
    return res.status(403).json({ message: "Cross-organization access denied." });
  }
  next();
};

module.exports = { protect, authorizeRoles, sameOrg };
