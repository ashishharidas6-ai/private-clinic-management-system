const express = require("express");
const router = express.Router();
const Slot = require("../models/Slot");
const Appointment = require("../models/Appointment");
const Counter = require("../models/Counter");
const { ensureAuthenticated, requirePermission } = require("../middleware/auth");
const { todayString, isPastSlot } = require("../utils/date");

// Atomic daily token number per doctor. Returns a number that no other
// booking for the same doctor and date can get. The counter starts at the
// current highest token number so old data is respected.
async function nextTokenNumber(doctorId, date) {
  const last = await Appointment.findOne({ doctor: doctorId, date })
    .sort({ tokenNumber: -1 })
    .select("tokenNumber")
    .lean();
  const currentMax = last?.tokenNumber || 0;

  const counter = await Counter.findOneAndUpdate(
    { _id: `${doctorId}:${date}` },
    [{ $set: { seq: { $add: [{ $max: [{ $ifNull: ["$seq", 0] }, currentMax] }, 1] } } }],
    { new: true, upsert: true }
  );
  return counter.seq;
}

// ---- BOOK A SLOT ----
// Only patients can book.
router.post("/book", ensureAuthenticated, requirePermission("patient:book-appointment"), async (req, res) => {
  const { slotId, attachments } = req.body;
  const patientId = req.user._id;

  let bookedSlot = null;

  try {
    // 1. Fetch slot info for validation (non-atomic read)
    const slot = await Slot.findById(slotId);
    if (!slot) {
      return res.status(404).json({ message: "Slot not found" });
    }

    // 2. Defensive check: reject past slots (clinic timezone)
    if (isPastSlot(slot.date, slot.startTime)) {
      return res.status(400).json({ message: "Cannot book a slot in the past." });
    }

    // 3. Check for conflicting booking (same doctor, same date, overlapping time)
    const conflict = await Appointment.findOne({
      patient: patientId,
      doctor: slot.doctor,
      date: slot.date,
      status: "booked",
      $or: [
        // Exact same start time = duplicate booking
        { startTime: slot.startTime },
        // Time range overlap: existing appointment overlaps with this slot
        {
          startTime: { $lt: slot.endTime },
          endTime: { $gt: slot.startTime },
        },
      ],
    });

    if (conflict) {
      return res.status(409).json({
        message: "You already have an appointment with this doctor at this time.",
      });
    }

    // 4. THE ATOMIC STEP: find a slot that is still "available" and flip it to
    // "booked" in ONE database operation. If two requests race for the same
    // slot, only the first one finds status:"available" — the second gets null.
    bookedSlot = await Slot.findOneAndUpdate(
      { _id: slotId, status: "available" },
      { status: "booked" },
      { new: true }
    );

    if (!bookedSlot) {
      return res.status(409).json({ message: "Sorry, this slot was just booked by someone else." });
    }

    // 5. Token number from an atomic counter (safe under concurrent bookings).
    const tokenNumber = await nextTokenNumber(bookedSlot.doctor, bookedSlot.date);

    // Attachments are only reported file names, not uploaded files.
    // Keep the shape small and safe.
    const safeAttachments = Array.isArray(attachments)
      ? attachments.slice(0, 10).map((file) => ({
          name: String(file?.name || "").slice(0, 200),
          size: String(file?.size || "").slice(0, 32),
        }))
      : [];

    const appointment = await Appointment.create({
      patient: patientId,
      doctor: bookedSlot.doctor,
      slot: bookedSlot._id,
      tokenNumber,
      date: bookedSlot.date,
      startTime: bookedSlot.startTime,
      endTime: bookedSlot.endTime, // store for overlap detection
      status: "booked",
      attachments: safeAttachments,
    });

    bookedSlot.appointment = appointment._id;
    await bookedSlot.save();

    res.status(201).json({ appointment, tokenNumber });
  } catch (err) {
    console.error("Booking error:", err);
    // Release the slot if the booking did not finish, so it is not lost.
    if (bookedSlot) {
      try {
        await Slot.findByIdAndUpdate(bookedSlot._id, { status: "available", appointment: null });
      } catch (releaseErr) {
        console.error("Slot release error:", releaseErr);
      }
    }
    res.status(500).json({ message: "Booking failed" });
  }
});

// ---- CANCEL AN APPOINTMENT ----
router.post("/:id/cancel", ensureAuthenticated, async (req, res) => {
  const { reason } = req.body;

  try {
    const appointment = await Appointment.findById(req.params.id);

    if (!appointment) return res.status(404).json({ message: "Appointment not found" });
    if (!appointment.patient.equals(req.user._id)) {
      return res.status(403).json({ message: "Not your appointment" });
    }
    // Only a booked (not yet visited) appointment can be cancelled.
    if (appointment.status !== "booked") {
      return res.status(400).json({
        message: `Cannot cancel an appointment with status: ${appointment.status}`,
      });
    }

    appointment.status = "cancelled";
    appointment.cancelReason = reason || "Not specified";
    await appointment.save();

    // Free up the slot again so someone else can book it
    await Slot.findByIdAndUpdate(appointment.slot, {
      status: "available",
      appointment: null,
    });

    res.json({ message: "Appointment cancelled", appointment });
  } catch (err) {
    console.error("Cancel error:", err);
    res.status(500).json({ message: "Cancellation failed" });
  }
});

// ---- MY APPOINTMENT HISTORY ----
router.get("/history", ensureAuthenticated, async (req, res) => {
  try {
    const appointments = await Appointment.find({ patient: req.user._id })
      .populate("doctor", "name specialization clinicName")
      .sort({ date: -1, startTime: -1 });

    res.json(appointments);
  } catch (err) {
    console.error("History error:", err);
    res.status(500).json({ message: "Failed to fetch history" });
  }
});

// ---- MY UPCOMING APPOINTMENTS ----
router.get("/upcoming", ensureAuthenticated, async (req, res) => {
  try {
    const today = todayString();

    const appointments = await Appointment.find({
      patient: req.user._id,
      date: { $gte: today },
      status: "booked",
    })
      .populate("doctor", "name specialization clinicName")
      .sort({ date: 1, startTime: 1 });

    res.json(appointments);
  } catch (err) {
    console.error("Upcoming error:", err);
    res.status(500).json({ message: "Failed to fetch upcoming appointments" });
  }
});

module.exports = router;
