const express = require("express");
const router = express.Router();
const Doctor = require("../models/Doctor");
const Slot = require("../models/Slot");
const { todayString, addDays } = require("../utils/date");

// List all doctors (patients browse this)
router.get("/", async (req, res) => {
  try {
    const doctors = await Doctor.find({ isActive: true }).select("-onLeaveDates");
    res.json(doctors);
  } catch (err) {
    console.error("Doctors list error:", err);
    res.status(500).json({ message: "Failed to fetch doctors" });
  }
});

// Get one doctor's available slots for the next 7 days
router.get("/:doctorId/slots", async (req, res) => {
  try {
    const { doctorId } = req.params;

    const today = todayString();
    const weekLater = addDays(today, 7);

    const slots = await Slot.find({
      doctor: doctorId,
      date: { $gte: today, $lte: weekLater },
      status: "available", // only show bookable ones
    }).sort({ date: 1, startTime: 1 });

    res.json(slots);
  } catch (err) {
    console.error("Doctor slots error:", err);
    res.status(500).json({ message: "Failed to fetch slots" });
  }
});

module.exports = router;
