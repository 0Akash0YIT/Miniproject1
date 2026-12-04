const express = require("express");
const mongoose = require("mongoose");
const authMiddleware = require("../middleware/authMiddleware");
const requireRole = require("../middleware/requireRole");
const Service = require("../models/Service");
const Trip = require("../models/Trip");

const router = express.Router();
router.use(authMiddleware, requireRole("traveller"));

const ownedTrip = (id, userId) => Trip.findOne({ _id: id, traveller: userId });

router.get("/", async (req, res, next) => {
  try {
    const trips = await Trip.find({ traveller: req.user.userId })
      .populate("selectedServices.service")
      .sort({ startDate: 1 });
    res.json({ success: true, trips });
  } catch (error) {
    next(error);
  }
});

router.post("/", async (req, res, next) => {
  try {
    const { title, origin = "", destination, startDate, endDate, travellers, budget = 0, preferences = [] } = req.body;
    const start = new Date(startDate);
    const end = new Date(endDate);
    const travellerCount = Number(travellers);
    if (!title?.trim() || !destination?.trim()) {
      return res.status(400).json({ success: false, message: "Trip title and destination are required." });
    }
    if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime()) || end < start) {
      return res.status(400).json({ success: false, message: "Choose valid trip dates." });
    }
    if (!Number.isInteger(travellerCount) || travellerCount < 1) {
      return res.status(400).json({ success: false, message: "Traveller count must be at least one." });
    }
    const trip = await Trip.create({
      traveller: req.user.userId,
      title: title.trim(),
      origin,
      destination: destination.trim(),
      startDate: start,
      endDate: end,
      travellers: travellerCount,
      budget: Number(budget),
      preferences: Array.isArray(preferences) ? preferences : [],
    });
    return res.status(201).json({ success: true, trip });
  } catch (error) {
    return next(error);
  }
});

router.get("/:id", async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ success: false, message: "Invalid trip ID." });
    }
    const trip = await ownedTrip(req.params.id, req.user.userId).populate(
      "selectedServices.service"
    );
    if (!trip) {
      return res.status(404).json({ success: false, message: "Trip not found." });
    }
    return res.json({ success: true, trip });
  } catch (error) {
    return next(error);
  }
});

router.put("/:id", async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ success: false, message: "Invalid trip ID." });
    }
    const fields = ["title", "origin", "destination", "startDate", "endDate", "travellers", "budget", "preferences"];
    const updates = Object.fromEntries(
      fields.filter((field) => req.body[field] !== undefined).map((field) => [field, req.body[field]])
    );
    const trip = await Trip.findOneAndUpdate(
      { _id: req.params.id, traveller: req.user.userId },
      updates,
      { returnDocument: "after", runValidators: true }
    ).populate("selectedServices.service");
    if (!trip) {
      return res.status(404).json({ success: false, message: "Trip not found." });
    }
    return res.json({ success: true, trip });
  } catch (error) {
    return next(error);
  }
});

router.delete("/:id", async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ success: false, message: "Invalid trip ID." });
    }
    const trip = await Trip.findOneAndDelete({
      _id: req.params.id,
      traveller: req.user.userId,
    });
    if (!trip) {
      return res.status(404).json({ success: false, message: "Trip not found." });
    }
    return res.json({ success: true, message: "Trip deleted." });
  } catch (error) {
    return next(error);
  }
});

router.post("/:id/services", async (req, res, next) => {
  try {
    const { serviceId, day, note = "" } = req.body;
    if (!mongoose.isValidObjectId(req.params.id) || !mongoose.isValidObjectId(serviceId)) {
      return res.status(400).json({ success: false, message: "Choose a valid trip and service." });
    }
    const [trip, service] = await Promise.all([
      ownedTrip(req.params.id, req.user.userId),
      Service.findOne({ _id: serviceId, status: "active" }),
    ]);
    if (!trip) {
      return res.status(404).json({ success: false, message: "Trip not found." });
    }
    if (!service || service.destination.toLowerCase() !== trip.destination.toLowerCase()) {
      return res.status(404).json({
        success: false,
        message: "Select an active service listed in this trip’s destination.",
      });
    }
    if (service.capacity < trip.travellers) {
      return res.status(400).json({
        success: false,
        message: "This listing does not have enough capacity for your group.",
      });
    }
    if (
      (service.availableFrom && service.availableFrom > trip.endDate) ||
      (service.availableTo && service.availableTo < trip.startDate)
    ) {
      return res.status(400).json({
        success: false,
        message: "This listing is not available during your trip dates.",
      });
    }
    if (trip.selectedServices.some((item) => String(item.service) === String(service._id))) {
      return res.status(409).json({ success: false, message: "This service is already in your itinerary." });
    }
    trip.selectedServices.push({ service: service._id, day: day || undefined, note });
    await trip.save();
    await trip.populate("selectedServices.service");
    return res.status(201).json({ success: true, trip });
  } catch (error) {
    return next(error);
  }
});

router.delete("/:id/services/:serviceId", async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id) || !mongoose.isValidObjectId(req.params.serviceId)) {
      return res.status(400).json({ success: false, message: "Invalid trip or service ID." });
    }
    const trip = await ownedTrip(req.params.id, req.user.userId);
    if (!trip) {
      return res.status(404).json({ success: false, message: "Trip not found." });
    }
    trip.selectedServices = trip.selectedServices.filter(
      (item) => String(item.service) !== req.params.serviceId
    );
    await trip.save();
    await trip.populate("selectedServices.service");
    return res.json({ success: true, trip });
  } catch (error) {
    return next(error);
  }
});

router.patch("/:id/services/:serviceId", async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id) || !mongoose.isValidObjectId(req.params.serviceId)) {
      return res.status(400).json({ success: false, message: "Invalid trip or service ID." });
    }
    const trip = await ownedTrip(req.params.id, req.user.userId);
    if (!trip) {
      return res.status(404).json({ success: false, message: "Trip not found." });
    }
    const itineraryItem = trip.selectedServices.find(
      (item) => String(item.service) === req.params.serviceId
    );
    if (!itineraryItem) {
      return res.status(404).json({ success: false, message: "Service is not in this itinerary." });
    }
    if (req.body.day) {
      const day = new Date(req.body.day);
      if (
        Number.isNaN(day.getTime()) ||
        day < trip.startDate ||
        day > trip.endDate
      ) {
        return res.status(400).json({ success: false, message: "Choose an itinerary date within the trip." });
      }
      itineraryItem.day = day;
    }
    if (req.body.note !== undefined) itineraryItem.note = req.body.note;
    await trip.save();
    await trip.populate("selectedServices.service");
    return res.json({ success: true, trip });
  } catch (error) {
    return next(error);
  }
});

router.post("/:id/expenses", async (req, res, next) => {
  try {
    const { title, category = "other", amount, date } = req.body;
    if (!title?.trim() || !Number.isFinite(Number(amount)) || Number(amount) < 0) {
      return res.status(400).json({ success: false, message: "Enter an expense title and a valid amount." });
    }
    const trip = await ownedTrip(req.params.id, req.user.userId);
    if (!trip) {
      return res.status(404).json({ success: false, message: "Trip not found." });
    }
    trip.expenses.push({ title: title.trim(), category, amount: Number(amount), date: date || undefined });
    await trip.save();
    return res.status(201).json({ success: true, trip });
  } catch (error) {
    return next(error);
  }
});

router.delete("/:id/expenses/:expenseId", async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id) || !mongoose.isValidObjectId(req.params.expenseId)) {
      return res.status(400).json({ success: false, message: "Invalid trip or expense ID." });
    }
    const trip = await ownedTrip(req.params.id, req.user.userId);
    if (!trip) {
      return res.status(404).json({ success: false, message: "Trip not found." });
    }
    const expense = trip.expenses.id(req.params.expenseId);
    if (!expense) {
      return res.status(404).json({ success: false, message: "Expense not found." });
    }
    expense.deleteOne();
    await trip.save();
    return res.json({ success: true, trip });
  } catch (error) {
    return next(error);
  }
});

module.exports = router;
