const express = require("express");
const mongoose = require("mongoose");
const authMiddleware = require("../middleware/authMiddleware");
const requireRole = require("../middleware/requireRole");
const Service = require("../models/Service");
const User = require("../models/User");
const createRateLimiter = require("../middleware/rateLimit");
const isValidMediaUrl = require("../utils/mediaUrl");
const verifyServiceLocation = require("../services/locationVerification");

const router = express.Router();
const providerOnly = [authMiddleware, requireRole("provider")];
const providerWriteLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  max: 30,
  message: "Too many provider updates. Please wait 15 minutes and try again.",
  keyGenerator: (req) => req.user.userId,
});
const allowedFields = [
  "title",
  "category",
  "destination",
  "address",
  "locationLink",
  "description",
  "price",
  "priceUnit",
  "capacity",
  "facilities",
  "imageUrl",
  "availableFrom",
  "availableTo",
  "status",
];

const pickServiceFields = (body) =>
  Object.fromEntries(
    allowedFields
      .filter((field) => body[field] !== undefined)
      .map((field) => [field, body[field]])
  );

router.get("/destinations", async (req, res, next) => {
  try {
    const destinations = await Service.aggregate([
      { $match: { status: "active" } },
      {
        $group: {
          _id: "$destination",
          serviceCount: { $sum: 1 },
          lowestPrice: { $min: "$price" },
          categories: { $addToSet: "$category" },
          imageUrl: { $first: "$imageUrl" },
        },
      },
      { $sort: { _id: 1 } },
    ]);

    res.json({ success: true, destinations });
  } catch (error) {
    next(error);
  }
});

router.get("/services/mine", providerOnly, async (req, res, next) => {
  try {
    const services = await Service.find({ provider: req.user.userId }).sort({
      updatedAt: -1,
    });
    res.json({ success: true, services });
  } catch (error) {
    next(error);
  }
});

router.get("/services", async (req, res, next) => {
  try {
    const query = { status: "active" };
    const destination = String(req.query.destination || "").trim();
    const category = String(req.query.category || "").trim();
    const search = String(req.query.search || "").trim();

    if (destination) query.destination = new RegExp(`^${destination.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`, "i");
    if (category && category !== "all") query.category = category;
    if (search) {
      const escaped = search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      query.$or = [
        { title: new RegExp(escaped, "i") },
        { destination: new RegExp(escaped, "i") },
        { description: new RegExp(escaped, "i") },
      ];
    }

    const services = await Service.find(query)
      .populate("provider", "fullName businessProfile")
      .sort({ createdAt: -1 })
      .limit(100);
    res.json({ success: true, services });
  } catch (error) {
    next(error);
  }
});

router.post("/services", ...providerOnly, providerWriteLimiter, async (req, res, next) => {
  try {
    const fields = pickServiceFields(req.body);
    if (!isValidMediaUrl(fields.imageUrl || "", "image")) {
      return res.status(400).json({ success: false, message: "Enter a valid HTTP(S) photo URL or upload a supported image." });
    }
    if (!fields.locationLink) {
      return res.status(400).json({
        success: false,
        message: "Paste a Google Maps or other supported map link for the service location.",
      });
    }
    const verifiedLocation = await verifyServiceLocation(fields);
    const service = await Service.create({
      ...fields,
      ...verifiedLocation,
      provider: req.user.userId,
    });
    res.status(201).json({ success: true, service });
  } catch (error) {
    if (error.status === 400) {
      return res.status(400).json({ success: false, message: error.message });
    }
    next(error);
  }
});

router.get("/services/:id", async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ success: false, message: "Invalid service ID." });
    }
    const service = await Service.findOne({
      _id: req.params.id,
      status: "active",
    }).populate("provider", "fullName businessProfile");
    if (!service) {
      return res.status(404).json({ success: false, message: "Service not found." });
    }
    return res.json({ success: true, service });
  } catch (error) {
    return next(error);
  }
});

router.put("/services/:id", ...providerOnly, providerWriteLimiter, async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ success: false, message: "Invalid service ID." });
    }
    const fields = pickServiceFields(req.body);
    if (
      fields.imageUrl !== undefined &&
      !isValidMediaUrl(fields.imageUrl, "image")
    ) {
      return res.status(400).json({ success: false, message: "Enter a valid HTTP(S) photo URL or upload a supported image." });
    }
    const existingService = await Service.findOne({
      _id: req.params.id,
      provider: req.user.userId,
    });
    if (!existingService) {
      return res.status(404).json({ success: false, message: "Service not found." });
    }
    const verifiedLocation = await verifyServiceLocation({
      destination: fields.destination ?? existingService.destination,
      address: fields.address ?? existingService.address,
      locationLink: fields.locationLink ?? existingService.locationLink,
      latitude: existingService.latitude,
      longitude: existingService.longitude,
    });
    const service = await Service.findOneAndUpdate(
      { _id: req.params.id, provider: req.user.userId },
      { ...fields, ...verifiedLocation },
      { returnDocument: "after", runValidators: true }
    );
    return res.json({ success: true, service });
  } catch (error) {
    if (error.status === 400) {
      return res.status(400).json({ success: false, message: error.message });
    }
    return next(error);
  }
});

router.delete("/services/:id", ...providerOnly, providerWriteLimiter, async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ success: false, message: "Invalid service ID." });
    }
    const service = await Service.findOneAndUpdate(
      { _id: req.params.id, provider: req.user.userId },
      { status: "inactive" },
      { returnDocument: "after" }
    );
    if (!service) {
      return res.status(404).json({ success: false, message: "Service not found." });
    }
    return res.json({ success: true, message: "Listing removed." });
  } catch (error) {
    return next(error);
  }
});

router.get("/provider/profile", providerOnly, async (req, res, next) => {
  try {
    const user = await User.findById(req.user.userId).select(
      "fullName email phone businessProfile"
    );
    if (!user) {
      return res.status(404).json({ success: false, message: "Provider account not found." });
    }
    return res.json({ success: true, profile: user });
  } catch (error) {
    return next(error);
  }
});

router.put("/provider/profile", ...providerOnly, providerWriteLimiter, async (req, res, next) => {
  try {
    if (
      typeof req.body.locationLink !== "string" ||
      !req.body.locationLink.trim()
    ) {
      return res.status(400).json({
        success: false,
        message: "Paste a Google Maps or other supported map link for your business location.",
      });
    }

    const fields = [
      "businessName",
      "description",
      "address",
      "destination",
      "website",
      "contactEmail",
      "locationLink",
    ];
    const fieldsToSave = Object.fromEntries(
      fields
        .filter((field) => req.body[field] !== undefined)
        .map((field) => [field, req.body[field]])
    );
    const verifiedLocation = await verifyServiceLocation({
      address: fieldsToSave.address,
      destination: fieldsToSave.destination,
      locationLink: fieldsToSave.locationLink,
    });
    const businessProfile = { ...fieldsToSave, ...verifiedLocation };
    const user = await User.findByIdAndUpdate(
      req.user.userId,
      { $set: Object.fromEntries(Object.entries(businessProfile).map(([key, value]) => [`businessProfile.${key}`, value])) },
      { returnDocument: "after", runValidators: true }
    ).select("fullName email phone businessProfile");
    if (!user) {
      return res.status(404).json({ success: false, message: "Provider account not found." });
    }
    return res.json({ success: true, profile: user });
  } catch (error) {
    return next(error);
  }
});

module.exports = router;
