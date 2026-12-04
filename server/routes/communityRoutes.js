const express = require("express");
const mongoose = require("mongoose");
const authMiddleware = require("../middleware/authMiddleware");
const CommunityPost = require("../models/CommunityPost");
const createRateLimiter = require("../middleware/rateLimit");
const isValidMediaUrl = require("../utils/mediaUrl");

const router = express.Router();
const communityWriteLimiter = createRateLimiter({
  windowMs: 60 * 60 * 1000,
  max: 10,
  message: "Too many community actions. Please try again later.",
  keyGenerator: (req) => req.user.userId,
});

router.get("/community", async (req, res, next) => {
  try {
    const posts = await CommunityPost.find()
      .populate("author", "fullName role")
      .sort({ createdAt: -1 })
      .limit(50);
    res.json({ success: true, posts });
  } catch (error) {
    next(error);
  }
});

router.post("/community", authMiddleware, communityWriteLimiter, async (req, res, next) => {
  try {
    const { destination, text, mediaUrl = "", mediaType = "image" } = req.body;
    if (!destination?.trim() || !text?.trim()) {
      return res.status(400).json({
        success: false,
        message: "Destination and experience are required.",
      });
    }
    if (!["image", "video"].includes(mediaType)) {
      return res.status(400).json({
        success: false,
        message: "Media type must be image or video.",
      });
    }
    if (!isValidMediaUrl(mediaUrl, mediaType)) {
      return res.status(400).json({
        success: false,
        message: "Enter a valid HTTP(S) media URL or upload a supported file.",
      });
    }
    const post = await CommunityPost.create({
      author: req.user.userId,
      destination: destination.trim(),
      text: text.trim(),
      mediaUrl,
      mediaType,
    });
    await post.populate("author", "fullName role");
    return res.status(201).json({ success: true, post });
  } catch (error) {
    return next(error);
  }
});

router.delete("/community/:id", authMiddleware, communityWriteLimiter, async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ success: false, message: "Invalid post ID." });
    }
    const post = await CommunityPost.findOneAndDelete({
      _id: req.params.id,
      author: req.user.userId,
    });
    if (!post) {
      return res.status(404).json({ success: false, message: "Post not found." });
    }
    return res.json({ success: true, message: "Post deleted." });
  } catch (error) {
    return next(error);
  }
});

module.exports = router;
