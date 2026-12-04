const crypto = require("node:crypto");
const fs = require("node:fs");
const path = require("node:path");
const express = require("express");
const multer = require("multer");
const authMiddleware = require("../middleware/authMiddleware");
const createRateLimiter = require("../middleware/rateLimit");

const router = express.Router();
const uploadDirectory = path.join(__dirname, "..", "uploads");
const MAX_FILE_BYTES = 20 * 1024 * 1024;
const MAX_STORAGE_BYTES = 1024 * 1024 * 1024;
let storedBytes;
let storageScan;
let reservedBytes = 0;
const uploadLimiter = createRateLimiter({
  windowMs: 60 * 60 * 1000,
  max: 10,
  message: "Too many uploads. Please wait an hour before uploading more.",
  keyGenerator: (req) => req.user.userId,
});
const acceptedTypes = {
  "image/jpeg": { extension: "jpg", matches: (bytes) => bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff },
  "image/png": { extension: "png", matches: (bytes) => bytes.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])) },
  "image/webp": { extension: "webp", matches: (bytes) => bytes.toString("ascii", 0, 4) === "RIFF" && bytes.toString("ascii", 8, 12) === "WEBP" },
  "video/mp4": { extension: "mp4", matches: (bytes) => bytes.toString("ascii", 4, 8) === "ftyp" },
  "video/webm": { extension: "webm", matches: (bytes) => bytes.subarray(0, 4).equals(Buffer.from([0x1a, 0x45, 0xdf, 0xa3])) },
};

const storage = multer.diskStorage({
  destination: (req, file, callback) => {
    fs.mkdir(uploadDirectory, { recursive: true }, (error) => callback(error, uploadDirectory));
  },
  filename: (req, file, callback) => {
    const fileType = acceptedTypes[file.mimetype];
    callback(null, `${crypto.randomBytes(16).toString("hex")}.${fileType.extension}`);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: MAX_FILE_BYTES, files: 1 },
  fileFilter: (req, file, callback) => {
    if (!acceptedTypes[file.mimetype]) {
      const error = new Error("Upload a JPEG, PNG, WebP, MP4 or WebM file.");
      error.status = 415;
      return callback(error);
    }
    return callback(null, true);
  },
});

async function getStoredBytes() {
  if (storedBytes !== undefined) return storedBytes;
  if (!storageScan) {
    storageScan = (async () => {
      await fs.promises.mkdir(uploadDirectory, { recursive: true });
      const entries = await fs.promises.readdir(uploadDirectory, { withFileTypes: true });
      let total = 0;
      for (const entry of entries) {
        if (entry.isFile()) {
          const stats = await fs.promises.stat(path.join(uploadDirectory, entry.name));
          total += stats.size;
        }
      }
      storedBytes = total;
      return total;
    })();
  }
  return storageScan;
}

function releaseStorageReservation(req) {
  if (req.mediaStorageReservation) {
    reservedBytes -= MAX_FILE_BYTES;
    req.mediaStorageReservation = false;
  }
}

async function reserveStorage(req, res, next) {
  try {
    const currentBytes = await getStoredBytes();
    if (currentBytes + reservedBytes + MAX_FILE_BYTES > MAX_STORAGE_BYTES) {
      return res.status(507).json({
        success: false,
        message: "Local media storage is full. Contact the TravelMate administrator.",
      });
    }
    reservedBytes += MAX_FILE_BYTES;
    req.mediaStorageReservation = true;
    return next();
  } catch (error) {
    return next(error);
  }
}

function parseUpload(req, res, next) {
  upload.single("file")(req, res, (error) => {
    if (error) {
      releaseStorageReservation(req);
      return next(error);
    }
    if (!req.file) {
      releaseStorageReservation(req);
      return res.status(400).json({ success: false, message: "Choose a file to upload." });
    }
    return next();
  });
}

async function matchesFileSignature(file) {
  const fileHandle = await fs.promises.open(file.path, "r");
  try {
    const bytes = Buffer.alloc(12);
    const { bytesRead } = await fileHandle.read(bytes, 0, bytes.length, 0);
    return acceptedTypes[file.mimetype].matches(bytes.subarray(0, bytesRead));
  } finally {
    await fileHandle.close();
  }
}

router.post("/media", authMiddleware, uploadLimiter, reserveStorage, parseUpload, async (req, res, next) => {
  try {
    if (!(await matchesFileSignature(req.file))) {
      await fs.promises.unlink(req.file.path);
      releaseStorageReservation(req);
      return res.status(415).json({
        success: false,
        message: "The file content does not match an allowed image or video type.",
      });
    }

    storedBytes += req.file.size;
    req.mediaFileStored = true;
    releaseStorageReservation(req);
    return res.status(201).json({
      success: true,
      mediaUrl: `/uploads/${req.file.filename}`,
      mediaType: req.file.mimetype.startsWith("video/") ? "video" : "image",
    });
  } catch (error) {
    if (req.file?.path) {
      try {
        await fs.promises.unlink(req.file.path);
      } catch (cleanupError) {
        if (!req.mediaFileStored) storedBytes += req.file.size;
        console.error("Failed to remove an incomplete media upload:", cleanupError);
      }
    }
    releaseStorageReservation(req);
    return next(error);
  }
});

module.exports = router;
