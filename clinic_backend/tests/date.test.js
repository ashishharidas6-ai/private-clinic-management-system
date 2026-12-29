// Unit tests for the date helpers. No database needed.
// Run with: npm test
const test = require("node:test");
const assert = require("node:assert/strict");
const { addDays, weekdayName, todayString, isPastSlot } = require("../utils/date");

test("addDays moves forward and backward across months", () => {
  assert.equal(addDays("2026-01-30", 3), "2026-02-02");
  assert.equal(addDays("2026-03-01", -1), "2026-02-28");
  assert.equal(addDays("2026-12-31", 1), "2027-01-01");
});

test("weekdayName returns the correct day name", () => {
  assert.equal(weekdayName("2026-12-28"), "Monday");
  assert.equal(weekdayName("2026-12-29"), "Tuesday");
  assert.equal(weekdayName("2027-01-03"), "Sunday");
});

test("todayString returns a YYYY-MM-DD string", () => {
  assert.match(todayString(), /^\d{4}-\d{2}-\d{2}$/);
});

test("isPastSlot rejects a past date and accepts a far future date", () => {
  assert.equal(isPastSlot("2000-01-01", "10:00"), true);
  assert.equal(isPastSlot("2999-01-01", "10:00"), false);
});
