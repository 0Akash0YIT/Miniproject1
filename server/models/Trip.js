const mongoose = require("mongoose");

const tripSchema = new mongoose.Schema(
  {
    traveller: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    title: { type: String, required: true, trim: true, maxlength: 120 },
    origin: { type: String, trim: true, default: "" },
    destination: { type: String, required: true, trim: true, index: true },
    startDate: { type: Date, required: true },
    endDate: { type: Date, required: true },
    travellers: { type: Number, required: true, min: 1, default: 1 },
    budget: { type: Number, min: 0, default: 0 },
    preferences: [{ type: String, trim: true }],
    selectedServices: [
      {
        service: { type: mongoose.Schema.Types.ObjectId, ref: "Service" },
        day: { type: Date },
        note: { type: String, trim: true, maxlength: 500, default: "" },
      },
    ],
    expenses: [
      {
        title: { type: String, required: true, trim: true, maxlength: 120 },
        category: {
          type: String,
          enum: ["transport", "accommodation", "food", "activities", "other"],
          default: "other",
        },
        amount: { type: Number, required: true, min: 0 },
        date: { type: Date, default: Date.now },
      },
    ],
  },
  { timestamps: true }
);

module.exports = mongoose.model("Trip", tripSchema);
