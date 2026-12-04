const express = require("express");
const mongoose = require("mongoose");
const authMiddleware = require("../middleware/authMiddleware");
const requireRole = require("../middleware/requireRole");
const Booking = require("../models/Booking");
const Service = require("../models/Service");
const createRateLimiter = require("../middleware/rateLimit");

const router = express.Router();
const travellerOnly = [authMiddleware, requireRole("traveller")];
const providerOnly = [authMiddleware, requireRole("provider")];
const bookingWriteLimiter = createRateLimiter({
  windowMs: 60 * 60 * 1000,
  max: 20,
  message: "Too many booking actions. Please try again later.",
  keyGenerator: (req) => req.user.userId,
});

router.get("/bookings/mine", travellerOnly, async (req, res, next) => {
  try {
    const bookings = await Booking.find({ traveller: req.user.userId })
      .populate("service")
      .populate("provider", "fullName businessProfile")
      .sort({ createdAt: -1 });
    res.json({ success: true, bookings });
  } catch (error) {
    next(error);
  }
});

router.get("/provider/bookings", providerOnly, async (req, res, next) => {
  try {
    const bookings = await Booking.find({ provider: req.user.userId })
      .populate("service")
      .populate("traveller", "fullName email phone")
      .sort({ createdAt: -1 });
    res.json({ success: true, bookings });
  } catch (error) {
    next(error);
  }
});

router.post("/bookings", ...travellerOnly, bookingWriteLimiter, async (req, res, next) => {
  try {
    const { serviceId, date, endDate, guests, message = "" } = req.body;
    if (!mongoose.isValidObjectId(serviceId)) {
      return res.status(400).json({ success: false, message: "Choose a valid service." });
    }
    const bookingDate = new Date(date);
    const requestedEndDate = endDate ? new Date(endDate) : null;
    const guestCount = Number(guests);
    if (
      Number.isNaN(bookingDate.getTime()) ||
      bookingDate < new Date(new Date().setHours(0, 0, 0, 0))
    ) {
      return res.status(400).json({ success: false, message: "Choose a valid upcoming date." });
    }
    if (!Number.isInteger(guestCount) || guestCount < 1) {
      return res.status(400).json({ success: false, message: "Guest count must be at least one." });
    }

    const service = await Service.findOne({ _id: serviceId, status: "active" });
    if (!service) {
      return res.status(404).json({ success: false, message: "This service is no longer available." });
    }
    if (String(service.provider) === String(req.user.userId)) {
      return res.status(400).json({ success: false, message: "You cannot book your own listing." });
    }
    if (
      service.category === "accommodation" &&
      (!requestedEndDate ||
        Number.isNaN(requestedEndDate.getTime()) ||
        requestedEndDate <= bookingDate)
    ) {
      return res.status(400).json({
        success: false,
        message: "Choose a checkout date after the check-in date.",
      });
    }
    if (
      service.category !== "accommodation" &&
      requestedEndDate &&
      requestedEndDate.getTime() !== bookingDate.getTime()
    ) {
      return res.status(400).json({
        success: false,
        message: "This service accepts a single booking date.",
      });
    }
    const checkoutDate =
      service.category === "accommodation"
        ? requestedEndDate
        : new Date(bookingDate.getTime() + 86400000);
    if (guestCount > service.capacity) {
      return res.status(400).json({
        success: false,
        message: `This listing supports up to ${service.capacity} guest(s).`,
      });
    }

    if (
      (service.availableFrom && bookingDate < service.availableFrom) ||
      (service.availableTo && checkoutDate > service.availableTo)
    ) {
      return res.status(400).json({
        success: false,
        message: "The requested dates are outside this listing’s availability.",
      });
    }

    const nights = Math.max(
      1,
      Math.ceil((checkoutDate - bookingDate) / 86400000)
    );
    const totalPrice =
      service.priceUnit === "per_person"
        ? service.price * guestCount
        : service.priceUnit === "per_night"
          ? service.price * nights
          : service.price;
    const booking = await Booking.create({
      service: service._id,
      traveller: req.user.userId,
      provider: service.provider,
      date: bookingDate,
      endDate: checkoutDate,
      guests: guestCount,
      totalPrice,
      message,
    });
    const populated = await booking.populate([
      { path: "service" },
      { path: "provider", select: "fullName businessProfile" },
    ]);
    return res.status(201).json({ success: true, booking: populated });
  } catch (error) {
    return next(error);
  }
});

router.patch("/bookings/:id/status", ...providerOnly, bookingWriteLimiter, async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ success: false, message: "Invalid booking ID." });
    }
    const { status } = req.body;
    if (!["accepted", "rejected"].includes(status)) {
      return res.status(400).json({ success: false, message: "Choose accepted or rejected." });
    }
    const pendingBooking = await Booking.findOne({
      _id: req.params.id,
      provider: req.user.userId,
      status: "pending",
    });
    if (!pendingBooking) {
      return res.status(404).json({
        success: false,
        message: "Pending booking not found for this provider.",
      });
    }
    if (status === "accepted") {
      const activeBookings = await Booking.find({
        _id: { $ne: pendingBooking._id },
        service: pendingBooking.service,
        status: "accepted",
        date: { $lt: pendingBooking.endDate },
        endDate: { $gt: pendingBooking.date },
      }).select("guests");
      const reservedGuests = activeBookings.reduce(
        (total, booking) => total + booking.guests,
        0
      );
      const service = await Service.findById(pendingBooking.service).select("capacity");
      if (service && reservedGuests + pendingBooking.guests > service.capacity) {
        return res.status(409).json({
          success: false,
          message: "Accepting this request would exceed the service capacity for those dates.",
        });
      }
    }
    const booking = await Booking.findOneAndUpdate(
      { _id: req.params.id, provider: req.user.userId, status: "pending" },
      { status },
      { returnDocument: "after", runValidators: true }
    )
      .populate("service")
      .populate("traveller", "fullName email phone");
    if (!booking) {
      return res.status(404).json({
        success: false,
        message: "Pending booking not found for this provider.",
      });
    }
    return res.json({ success: true, booking });
  } catch (error) {
    return next(error);
  }
});

router.patch("/bookings/:id/cancel", ...travellerOnly, bookingWriteLimiter, async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ success: false, message: "Invalid booking ID." });
    }
    const booking = await Booking.findOneAndUpdate(
      { _id: req.params.id, traveller: req.user.userId, status: "pending" },
      { status: "cancelled" },
      { returnDocument: "after" }
    );
    if (!booking) {
      return res.status(404).json({
        success: false,
        message: "Pending booking not found for this traveller.",
      });
    }
    return res.json({ success: true, booking });
  } catch (error) {
    return next(error);
  }
});

module.exports = router;
