const mongoose = require("mongoose");

// Atomic sequence counter. Used for daily token numbers per doctor.
// _id is a key such as "<doctorId>:<YYYY-MM-DD>".
const counterSchema = new mongoose.Schema({
  _id: { type: String },
  seq: { type: Number, default: 0 },
});

module.exports = mongoose.model("Counter", counterSchema);
