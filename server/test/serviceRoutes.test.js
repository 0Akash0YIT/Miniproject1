const assert = require("node:assert/strict");
const { test } = require("node:test");
const express = require("express");
const jwt = require("jsonwebtoken");
const mongoose = require("mongoose");
const GeocodeCache = require("../models/GeocodeCache");
const Service = require("../models/Service");

process.env.JWT_SECRET = "travelmate-service-test-secret";

const serviceRoutes = require("../routes/serviceRoutes");

test("provider listings save verified coordinates for the traveller map", async () => {
  const originalFindOne = GeocodeCache.findOne;
  const originalCacheCreate = GeocodeCache.create;
  const originalServiceCreate = Service.create;
  const originalFetch = global.fetch;
  const cache = new Map();
  let createdService;

  GeocodeCache.findOne = (filter) => ({
    lean: async () => cache.get(filter.queryKey) || null,
  });
  GeocodeCache.create = async (entry) => {
    cache.set(entry.queryKey, entry);
    return entry;
  };
  Service.create = async (service) => {
    createdService = { _id: new mongoose.Types.ObjectId().toString(), ...service };
    return createdService;
  };
  global.fetch = async (url) => {
    if (url.hostname === "maps.app.goo.gl") {
      return {
        status: 302,
        headers: {
          get: () => "https://www.google.com/maps/@12.4244,75.7382,17z",
        },
        body: { cancel: async () => {} },
      };
    }
    if (url.pathname.endsWith("/reverse") && url.searchParams.get("lat") === "0") {
      return { ok: false, status: 404 };
    }
    return url.pathname.endsWith("/reverse")
      ? {
          ok: true,
          json: async () => ({
            lat: "12.4244",
            lon: "75.7382",
            display_name: "Madikeri, Karnataka, India",
          }),
        }
      : {
          ok: true,
          json: async () => [
            {
              lat: "12.4244",
              lon: "75.7382",
              display_name: "Madikeri, Karnataka, India",
              boundingbox: ["12", "13", "75", "76"],
            },
          ],
        };
  };

  const app = express();
  app.use(express.json());
  app.use("/api", serviceRoutes);
  const server = app.listen(0, "127.0.0.1");

  try {
    await new Promise((resolve) => server.once("listening", resolve));
    const token = jwt.sign(
      { userId: new mongoose.Types.ObjectId().toString(), role: "provider" },
      process.env.JWT_SECRET
    );
    const endpoint = `http://127.0.0.1:${server.address().port}/api/services`;
    const publish = (locationLink) =>
      originalFetch(endpoint, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          title: "Coorg walk",
          category: "activity",
          destination: "Coorg",
          address: "Madikeri",
          locationLink,
          description: "A local guided walk.",
          price: 500,
          capacity: 4,
        }),
      });
    const rejected = await publish("https://www.google.com/maps/@0,0,17z");
    assert.equal(rejected.status, 400);
    assert.equal(createdService, undefined);

    const response = await publish("https://maps.app.goo.gl/example");
    const result = await response.json();

    assert.equal(response.status, 201);
    assert.equal(result.service.latitude, 12.4244);
    assert.equal(result.service.longitude, 75.7382);
    assert.equal(result.service.locationLink, "https://maps.app.goo.gl/example");
    assert.equal(
      result.service.verifiedLocation,
      "Madikeri, Karnataka, India"
    );
    assert.equal(createdService.verifiedLocation, result.service.verifiedLocation);
  } finally {
    if (server.listening) {
      await new Promise((resolve, reject) => {
        server.close((error) => (error ? reject(error) : resolve()));
      });
    }
    GeocodeCache.findOne = originalFindOne;
    GeocodeCache.create = originalCacheCreate;
    Service.create = originalServiceCreate;
    global.fetch = originalFetch;
  }
});
