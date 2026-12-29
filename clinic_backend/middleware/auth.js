const { hasPermission } = require("../config/permissions");

// Session cookie is the only auth method.
async function ensureAuthenticated(req, res, next) {
  const user = req.isAuthenticated && req.isAuthenticated() ? req.user : null;
  const isAuth = Boolean(user);

  if (isAuth && user) {
    const isPasswordChangeRoute = req.originalUrl === "/api/auth/change-password" || req.originalUrl === "/api/auth/logout" || req.originalUrl.includes("/api/auth/me");
    if (user.mustChangePassword && !isPasswordChangeRoute) {
      return res.status(403).json({ 
        message: "You must change your password before accessing the system.", 
        mustChangePassword: true 
      });
    }
    return next();
  }

  res.status(401).json({ message: "Unauthorized. Please log in." });
}

// One auth check for every role/permission guard. Works with session auth.
function isLoggedIn(req) {
  return Boolean(req.isAuthenticated && req.isAuthenticated() && req.user);
}

function ensureRole(roles) {
  return (req, res, next) => {
    if (!isLoggedIn(req)) {
      return res.status(401).json({ message: "Unauthorized" });
    }
    if (roles.includes(req.user.role)) {
      return next();
    }
    res.status(403).json({ message: "Forbidden: insufficient role" });
  };
}

function ensureAdmin(req, res, next) {
  return ensureRole(["admin"])(req, res, next);
}

function ensureDoctor(req, res, next) {
  return ensureRole(["doctor"])(req, res, next);
}

function requirePermission(action) {
  return (req, res, next) => {
    if (!isLoggedIn(req)) {
      return res.status(401).json({ message: "Unauthorized" });
    }
    if (hasPermission(req.user.role, action)) {
      return next();
    }
    res.status(403).json({ message: "Forbidden: insufficient permissions" });
  };
}

// Ensure the user owns the resource or is an admin
function requireOwnership(resourceUserIdGetter) {
  return (req, res, next) => {
    if (!isLoggedIn(req)) {
      return res.status(401).json({ message: "Unauthorized" });
    }
    if (req.user.role === "admin") {
      return next();
    }
    
    const resourceUserId = resourceUserIdGetter(req);
    if (!resourceUserId || resourceUserId.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: "Forbidden: resource ownership required" });
    }
    
    next();
  };
}

module.exports = {
  ensureAuthenticated,
  ensureRole,
  ensureAdmin,
  ensureDoctor,
  requirePermission,
  requireOwnership
};
