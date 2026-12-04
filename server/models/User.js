const mongoose = require("mongoose");

const userSchema = new mongoose.Schema(
  {
    fullName: {
      type: String,
      required: true,
      trim: true,
    },

    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },

    phone: {
      type: String,
      required: true,
      trim: true,
    },

    password: {
      type: String,
      required: true,
      minlength: 8,
    },

    passwordResetTokenHash: {
      type: String,
      select: false,
    },

    passwordResetExpiresAt: {
      type: Date,
      select: false,
    },

    role: {
      type: String,
      enum: ["traveller", "provider"],
      default: "traveller",
    },

    businessProfile: {
      businessName: { type: String, trim: true, default: "" },
      description: { type: String, trim: true, default: "" },
      address: { type: String, trim: true, maxlength: 200, default: "" },
      destination: { type: String, trim: true, maxlength: 120, default: "" },
      website: { type: String, trim: true, default: "" },
      contactEmail: { type: String, trim: true, lowercase: true, default: "" },
      locationLink: { type: String, trim: true, maxlength: 2048, default: "" },
      verifiedLocation: { type: String, trim: true, default: "" },
      latitude: { type: Number, min: -90, max: 90 },
      longitude: { type: Number, min: -180, max: 180 },
    },
  },
  {
    timestamps: true,
  }
);

const User = mongoose.model("User", userSchema);

module.exports = User;