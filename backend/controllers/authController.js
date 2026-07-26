const User = require("../models/User");
const Organization = require("../models/Organization");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");

// Build JWT payload from a user document
function signToken(user) {
  return jwt.sign(
    {
      id:     user._id,
      role:   user.role,
      status: user.status,
      orgId:  user.organizationId ? String(user.organizationId) : null
    },
    process.env.JWT_SECRET,
    { expiresIn: "1d" }
  );
}

// Safe public shape returned to the client
function publicUser(user) {
  return {
    id:             user._id,
    name:           user.name,
    email:          user.email,
    role:           user.role,
    status:         user.status,
    organizationId: user.organizationId ? String(user.organizationId) : null
  };
}

// ── POST /api/auth/register ──────────────────────────────────────────────────
// Public registration — no role selection.
// Account starts as role:"pending" / status:"pending".
// An org admin must approve and assign a role before the user can log in.
exports.registerUser = async (req, res) => {
  try {
    const { name, email, password, organizationCode } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({ message: "Name, email and password are required" });
    }
    if (password.length < 8) {
      return res.status(400).json({ message: "Password must be at least 8 characters" });
    }

    const normalizedEmail = email.toLowerCase().trim();

    const userExists = await User.findOne({ email: normalizedEmail });
    if (userExists) {
      return res.status(400).json({ message: "An account with this email already exists" });
    }

    // Resolve organization: code → domain → error
    let organization = null;

    if (organizationCode) {
      // 1. Explicit code takes priority
      organization = await Organization.findOne({
        code:   organizationCode.trim().toUpperCase(),
        status: { $in: ["active", "trial"] }
      });
      if (!organization) {
        return res.status(400).json({ message: "Invalid or inactive organization code" });
      }
    } else {
      // 2. Auto-match by email domain
      const domain = normalizedEmail.split("@")[1];
      if (domain) {
        organization = await Organization.findOne({
          domain,
          status: { $in: ["active", "trial"] }
        });
      }
      // 3. No match — require a code
      if (!organization) {
        return res.status(400).json({
          message: "Organization not found. Please provide your organization code to register."
        });
      }
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const user = await User.create({
      name:           name.trim(),
      email:          normalizedEmail,
      password:       hashedPassword,
      role:           "pending",
      status:         "pending",
      organizationId: organization ? organization._id : null
    });

    res.status(201).json({
      message: "Registration successful. Your account is pending admin approval.",
      user: publicUser(user)
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// ── POST /api/auth/login ─────────────────────────────────────────────────────
exports.loginUser = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ message: "Email and password are required" });
    }

    const user = await User.findOne({ email: email.toLowerCase().trim() });
    if (!user) {
      return res.status(400).json({ message: "Invalid credentials" });
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(400).json({ message: "Invalid credentials" });
    }

    if (user.status === "suspended") {
      return res.status(403).json({
        message: "Your account has been suspended. Contact your administrator."
      });
    }

    if (user.status === "pending") {
      return res.status(403).json({
        message: "Your account is pending approval. Please wait for an admin to activate it."
      });
    }

    // Check org status — block login if the whole org is suspended
    if (user.organizationId) {
      const org = await Organization.findById(user.organizationId).select("status");
      if (org && org.status === "suspended") {
        return res.status(403).json({
          message: "Your organization account has been suspended. Contact the platform administrator."
        });
      }
    }

    const token = signToken(user);

    res.json({
      message: "Login successful",
      token,
      user: publicUser(user)
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// ── GET /api/auth/me ─────────────────────────────────────────────────────────
exports.getMe = async (req, res) => {
  try {
    const user = await User.findById(req.user.id)
      .select("-password")
      .populate("organizationId", "name code logo domain");

    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    res.json({ user: publicUser(user) });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};
