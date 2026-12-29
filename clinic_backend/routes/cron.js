const express = require("express");
const router = express.Router();
const { generateSlotsForAllDoctors } = require("../utils/generateSlots");

// Shared secret — the cron service sends this in the x-cron-secret header.
// Set CRON_SECRET in the environment. If it is not set, the route is closed.
function checkSecret(req) {
  const secret = process.env.CRON_SECRET;
  // Fail closed: no secret configured means no access.
  if (!secret) return false;
  // Header only. Secrets in the URL end up in logs and browser history.
  return req.headers["x-cron-secret"] === secret;
}

// GET /api/cron/generate-slots (POST also accepted)
// Regenerates the 7-day rolling slot window for every active doctor.
// Idempotent — the unique index on Slot prevents duplicates.
const generateSlotsHandler = async (req, res) => {
  if (!checkSecret(req)) {
    return res.status(401).json({ message: "Unauthorized" });
  }

  try {
    const result = await generateSlotsForAllDoctors(7);
    res.json({
      message: "Slot generation complete",
      doctorsProcessed: result.doctorsProcessed,
      newSlots: result.newSlots,
    });
  } catch (err) {
    console.error("Cron generate-slots error:", err);
    res.status(500).json({ message: "Slot generation failed" });
  }
};

// GET kept for existing cron services. POST is the preferred method.
router.get("/generate-slots", generateSlotsHandler);
router.post("/generate-slots", generateSlotsHandler);

module.exports = router;
