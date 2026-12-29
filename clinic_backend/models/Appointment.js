const mongoose = require("mongoose");

const appointmentSchema = new mongoose.Schema(
  {
    patient: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    doctor: { type: mongoose.Schema.Types.ObjectId, ref: "Doctor", required: true },
    slot: { type: mongoose.Schema.Types.ObjectId, ref: "Slot", required: true },
    tokenNumber: { type: Number, required: true }, // e.g. Token #5 for that doctor that day
    date: { type: String, required: true },
    startTime: { type: String, required: true }, // "10:00"
    endTime: { type: String }, // "10:30" — used for overlap detection
    status: {
      type: String,
      enum: ["booked", "completed", "cancelled", "no-show"],
      default: "booked",
    },
    cancelReason: { type: String },
    consultationNotes: { type: String }, // doctor fills this in after visit
    prescription: { type: String },
    // Patient-described report names. Files are not uploaded or stored.
    attachments: [
      {
        _id: false,
        name: { type: String, maxlength: 200 },
        size: { type: String, maxlength: 32 },
      },
    ],
  },
  { timestamps: true }
);

// Indexes for the common lookups: patient history and doctor day list.
appointmentSchema.index({ patient: 1, date: 1 });
appointmentSchema.index({ doctor: 1, date: 1 });

module.exports = mongoose.model("Appointment", appointmentSchema);
