const mongoose = require("mongoose");

const serviceSchema = new mongoose.Schema(
  {
    provider: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    title: { type: String, required: true, trim: true, maxlength: 120 },
    category: {
      type: String,
      required: true,
      enum: ["accommodation", "activity", "transport", "guide", "food", "other"],
      index: true,
    },
    destination: {
      type: String,
      required: true,
      trim: true,
      maxlength: 120,
      index: true,
    },
    address: { type: String, trim: true, maxlength: 200, default: "" },
    locationLink: { type: String, trim: true, maxlength: 2048, default: "" },
    verifiedLocation: { type: String, trim: true, default: "" },
    description: { type: String, required: true, trim: true, maxlength: 3000 },
    price: { type: Number, required: true, min: 0 },
    priceUnit: {
      type: String,
      enum: ["per_person", "per_night", "per_trip", "per_service"],
      default: "per_service",
    },
    capacity: { type: Number, min: 1, default: 1 },
    facilities: [{ type: String, trim: true }],
    imageUrl: { type: String, trim: true, default: "" },
    latitude: { type: Number, min: -90, max: 90 },
    longitude: { type: Number, min: -180, max: 180 },
    availableFrom: { type: Date },
    availableTo: { type: Date },
    status: {
      type: String,
      enum: ["active", "inactive"],
      default: "active",
      index: true,
    },
  },
  { timestamps: true }
);

serviceSchema.index({ destination: 1, category: 1, status: 1 });

module.exports = mongoose.model("Service", serviceSchema);
