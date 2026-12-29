// Date helpers for the frontend. "Today" uses the clinic timezone so the
// browser timezone does not change the date shown. Set VITE_CLINIC_TIMEZONE
// in the frontend .env (default: UTC). Keep it equal to CLINIC_TIMEZONE.

const TIMEZONE = import.meta.env.VITE_CLINIC_TIMEZONE || "UTC";

export function todayString() {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: TIMEZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}
