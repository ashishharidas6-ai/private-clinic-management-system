// Unit tests for the auth guards. No database needed.
// Run with: npm test
const test = require("node:test");
const assert = require("node:assert/strict");
const { ensureAuthenticated, ensureRole, requirePermission } = require("../middleware/auth");

function makeRes() {
  const res = {
    statusCode: 200,
    body: null,
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(payload) {
      this.body = payload;
      return this;
    },
  };
  return res;
}

test("ensureAuthenticated rejects a request without a session", () => {
  const req = { isAuthenticated: () => false, originalUrl: "/api/doctors" };
  const res = makeRes();
  let nextCalled = false;
  ensureAuthenticated(req, res, () => {
    nextCalled = true;
  });
  assert.equal(res.statusCode, 401);
  assert.equal(nextCalled, false);
});

test("ensureAuthenticated blocks a user that must change the password", () => {
  const req = {
    isAuthenticated: () => true,
    user: { mustChangePassword: true },
    originalUrl: "/api/doctors",
  };
  const res = makeRes();
  let nextCalled = false;
  ensureAuthenticated(req, res, () => {
    nextCalled = true;
  });
  assert.equal(res.statusCode, 403);
  assert.equal(res.body.mustChangePassword, true);
  assert.equal(nextCalled, false);
});

test("ensureAuthenticated lets a normal user through", () => {
  const req = {
    isAuthenticated: () => true,
    user: { mustChangePassword: false },
    originalUrl: "/api/doctors",
  };
  const res = makeRes();
  let nextCalled = false;
  ensureAuthenticated(req, res, () => {
    nextCalled = true;
  });
  assert.equal(nextCalled, true);
});

test("ensureRole returns 401 without login and 403 for the wrong role", () => {
  const guard = ensureRole(["admin"]);

  let res = makeRes();
  guard({ isAuthenticated: () => false }, res, () => {});
  assert.equal(res.statusCode, 401);

  res = makeRes();
  guard({ isAuthenticated: () => true, user: { role: "patient" } }, res, () => {});
  assert.equal(res.statusCode, 403);

  let passed = false;
  guard({ isAuthenticated: () => true, user: { role: "admin" } }, makeRes(), () => {
    passed = true;
  });
  assert.equal(passed, true);
});

test("requirePermission allows a patient to book and blocks a patient from admin data", () => {
  const book = requirePermission("patient:book-appointment");
  const readUsers = requirePermission("admin:read-users");

  let allowed = false;
  book({ isAuthenticated: () => true, user: { role: "patient" } }, makeRes(), () => {
    allowed = true;
  });
  assert.equal(allowed, true);

  const res = makeRes();
  readUsers({ isAuthenticated: () => true, user: { role: "patient" } }, res, () => {});
  assert.equal(res.statusCode, 403);
});
