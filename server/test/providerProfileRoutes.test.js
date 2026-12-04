const assert = require("node:assert/strict");
const { test } = require("node:test");
const express = require("express");
const jwt = require("jsonwebtoken");
const mongoose = require("mongoose");
const GeocodeCache = require("../models/GeocodeCache");
const User = require("../models/User");

process.env.JWT_SECRET = "travelmate-profile-test-secret";

const serviceRoutes = require("../routes/serviceRoutes");

test("business profile only saves locations verified from map links", async (t) => {
  const originalFindOne = GeocodeCache.findOne;
  const originalCacheCreate = GeocodeCache.create;
  const originalFindByIdAndUpdate = User.findByIdAndUpdate;
  const originalFetch = global.fetch;
  const cache = new Map();
  const savedUpdates = [];

  GeocodeCache.findOne = (filter) => ({
    lean: async () => cache.get(filter.queryKey) || null,
  });
  GeocodeCache.create = async (entry) => {
    cache.set(entry.queryKey, entry);
    return entry;
  };
  User.findByIdAndUpdate = (userId, update) => ({
    select: async () => {
      savedUpdates.push({ userId, update });
      const businessProfile = Object.fromEntries(
        Object.entries(update.$set).map(([field, value]) => [
          field.replace("businessProfile.", ""),
          value,
        ])
      );
      return {
        fullName: "Provider",
        email: "provider@example.com",
        phone: "000",
        businessProfile,
      };
    },
  });
  global.fetch = async (url) => {
    if (url.searchParams.get("lat") === "0") {
      return { ok: false, status: 404 };
    }
    return {
      ok: true,
      json: async () => ({
        lat: "12.4244",
        lon: "75.7382",
        display_name: "Madikeri, Karnataka, India",
      }),
    };
  };

  const app = express();
  app.use(express.json());
  app.use("/api", serviceRoutes);
  app.use((error, req, res, next) => {
    if (res.headersSent) return next(error);
    return res.status(error.status || 500).json({ success: false, message: error.message });
  });
  const server = app.listen(0, "127.0.0.1");
  t.after(async () => {
    if (server.listening) {
      await new Promise((resolve, reject) => {
        server.close((error) => (error ? reject(error) : resolve()));
      });
    }
    GeocodeCache.findOne = originalFindOne;
    GeocodeCache.create = originalCacheCreate;
    User.findByIdAndUpdate = originalFindByIdAndUpdate;
    global.fetch = originalFetch;
  });

  await new Promise((resolve) => server.once("listening", resolve));
  const token = jwt.sign(
    { userId: new mongoose.Types.ObjectId().toString(), role: "provider" },
    process.env.JWT_SECRET
  );
  const endpoint = `http://127.0.0.1:${server.address().port}/api/provider/profile`;
  const saveProfile = (locationLink) =>
    originalFetch(endpoint, {
      method: "PUT",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        businessName: "Coorg Walks",
        destination: "Coorg",
        address: "Madikeri",
        locationLink,
      }),
    });

  const unsupported = await saveProfile(
    "https://example.com/@12.4244,75.7382"
  );
  assert.equal(unsupported.status, 400);
  assert.equal(savedUpdates.length, 0);

  const unavailable = await saveProfile(
    "https://www.google.com/maps/@0,0,17z"
  );
  assert.equal(unavailable.status, 400);
  assert.equal(savedUpdates.length, 0);

  const valid = await saveProfile(
    "https://www.google.com/maps/@12.4244,75.7382,17z"
  );
  assert.equal(valid.status, 200);
  const result = await valid.json();
  assert.equal(result.profile.businessProfile.latitude, 12.4244);
  assert.equal(result.profile.businessProfile.longitude, 75.7382);
  assert.equal(
    result.profile.businessProfile.verifiedLocation,
    "Madikeri, Karnataka, India"
  );
  assert.equal(savedUpdates.length, 1);
});
