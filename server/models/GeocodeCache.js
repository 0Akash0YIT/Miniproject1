const mongoose = require("mongoose");

const geocodeCacheSchema = new mongoose.Schema(
  {
    queryKey: { type: String, required: true, unique: true },
    query: { type: String, required: true },
    found: { type: Boolean, required: true },
    latitude: Number,
    longitude: Number,
    south: Number,
    north: Number,
    west: Number,
    east: Number,
    displayName: String,
    expiresAt: { type: Date, required: true, index: { expires: 0 } },
  },
  { timestamps: true }
);

module.exports = mongoose.model("GeocodeCache", geocodeCacheSchema);
