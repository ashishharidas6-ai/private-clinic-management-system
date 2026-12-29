const rateLimit = require("express-rate-limit");
const helmet = require("helmet");
const mongoSanitize = require("express-mongo-sanitize");

const isProd = process.env.NODE_ENV === "production";

// ---- Helmet: sets various HTTP security headers ----
// CSRF secret is stored in the session (session is required and already set up).
// The frontend gets the token from GET /api/csrf-token and sends it in the
// X-CSRF-Token header on every mutating request.
const csrfConfig = require("csurf")();

const helmetConfig = helmet({
  contentSecurityPolicy: false,
  crossOriginResourcePolicy: { policy: "same-origin" },
  hsts: {
    maxAge: 31536000,
    includeSubDomains: true,
    preload: true,
  },
  referrerPolicy: { policy: "no-referrer" },
});

// ---- Rate limiting ----
const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 300,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: "Too many requests — please try again later." },
});

const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 5,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: "Too many login attempts — please try again later." },
});

const passwordLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 5,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: "Too many attempts — please try again later." },
});

// No operator allow list: every "$" key from user input is neutralized.
const mongoSanitizeConfig = mongoSanitize({
  replaceWith: "_",
});

module.exports = {
  helmetConfig,
  apiLimiter,
  loginLimiter,
  passwordLimiter,
  mongoSanitizeConfig,
  csrfConfig,
};
