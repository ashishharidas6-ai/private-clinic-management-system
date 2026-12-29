// Date helpers. All "today" logic uses the clinic timezone, not the server
// timezone. Set CLINIC_TIMEZONE in .env (default: UTC).

const TIMEZONE = process.env.CLINIC_TIMEZONE || "UTC";

// Returns the clinic-local date for a Date object as "YYYY-MM-DD".
function toClinicDateString(date = new Date()) {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: TIMEZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(date);
}

// Today's date in the clinic timezone as "YYYY-MM-DD".
function todayString() {
  return toClinicDateString(new Date());
}

// Current clinic time as "HH:mm" (24-hour).
function nowClinicTime() {
  return new Intl.DateTimeFormat("en-GB", {
    timeZone: TIMEZONE,
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(new Date());
}

// Add days to a "YYYY-MM-DD" string and return the new string.
function addDays(dateStr, days) {
  const d = new Date(`${dateStr}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().split("T")[0];
}

// Weekday name ("Sunday" .. "Saturday") for a "YYYY-MM-DD" string.
const DAY_NAMES = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
function weekdayName(dateStr) {
  return DAY_NAMES[new Date(`${dateStr}T12:00:00Z`).getUTCDay()];
}

// True if the slot date + start time is in the past (clinic timezone).
function isPastSlot(dateStr, startTime) {
  return `${dateStr}T${startTime}` < `${todayString()}T${nowClinicTime()}`;
}

module.exports = {
  TIMEZONE,
  toClinicDateString,
  todayString,
  nowClinicTime,
  addDays,
  weekdayName,
  isPastSlot,
};
