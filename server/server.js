require("dotenv").config();
const express = require("express");
const cors = require("cors");
const mongoose = require("mongoose");
const dns = require("node:dns");
const path = require("node:path");
const authMiddleware = require("./middleware/authMiddleware");
const createRateLimiter = require("./middleware/rateLimit");
const serviceRoutes = require("./routes/serviceRoutes");
const bookingRoutes = require("./routes/bookingRoutes");
const tripRoutes = require("./routes/tripRoutes");
const communityRoutes = require("./routes/communityRoutes");
const mediaRoutes = require("./routes/mediaRoutes");
const aiRoutes = require("./routes/aiRoutes");


const configuredDnsServers = process.env.MONGODB_DNS_SERVERS
  ?.split(",")
  .map((server) => server.trim())
  .filter(Boolean);
if (configuredDnsServers?.length) {
  dns.setServers(configuredDnsServers);
}

const authRoutes = require("./routes/authRoutes");

const app = express();
const apiLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  max: 300,
  message: "Too many requests. Please wait before trying again.",
});

// Middleware
app.use(cors());
app.use(express.json({ limit: "256kb" }));
app.use(
  "/uploads",
  express.static(path.join(__dirname, "uploads"), {
    dotfiles: "deny",
    index: false,
    maxAge: "1d",
    setHeaders: (res) => res.setHeader("X-Content-Type-Options", "nosniff"),
  })
);
app.use("/api", apiLimiter);

// Health check
app.get("/api/health", (req, res) => {
  res.status(200).json({
    success: true,
    message: "TravelMate backend is running!",
  });
});
app.get("/api/auth/profile", authMiddleware, (req, res) => {
  res.status(200).json({
    success: true,
    message: "You have accessed a protected route.",
    user: req.user,
  });
});

// Authentication routes
app.use("/api/auth", authRoutes);
app.use("/api/ai", aiRoutes);
app.use("/api", mediaRoutes);
app.use("/api", serviceRoutes);
app.use("/api", bookingRoutes);
app.use("/api/trips", tripRoutes);
app.use("/api", communityRoutes);

app.use((error, req, res, next) => {
  console.error("API error:", error);

  if (res.headersSent) {
    return next(error);
  }

  if (error.status === 413 || error.code === "LIMIT_FILE_SIZE" || error.type === "entity.too.large") {
    return res.status(413).json({
      success: false,
      message: "The request or uploaded file is too large.",
    });
  }

  if (error.status === 415) {
    return res.status(415).json({ success: false, message: error.message });
  }

  if (error.status === 400) {
    return res.status(400).json({ success: false, message: error.message });
  }

  if (error.name === "MulterError") {
    return res.status(400).json({ success: false, message: "The upload request is invalid." });
  }

  if (error.status === 429 || error.status === 503) {
    return res.status(error.status).json({ success: false, message: error.message });
  }

  if (error.name === "ValidationError" || error.name === "CastError") {
    return res.status(400).json({
      success: false,
      message: error.message,
    });
  }

  return res.status(500).json({
    success: false,
    message: "An unexpected server error occurred.",
  });
});

// Database connection
mongoose
  .connect(process.env.MONGODB_URI)
  .then(() => {
    console.log("MongoDB connected successfully!");

    const PORT = process.env.PORT || 5000;

    app.listen(PORT, () => {
      console.log(`TravelMate server running on port ${PORT}`);
    });
  })
  .catch((error) => {
    console.error("MongoDB connection failed:", error.message);
    process.exit(1);
  });