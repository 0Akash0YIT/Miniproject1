const assert = require("node:assert/strict");
const { test } = require("node:test");
const express = require("express");
const jwt = require("jsonwebtoken");
const mongoose = require("mongoose");
const Booking = require("../models/Booking");
const Service = require("../models/Service");
const Trip = require("../models/Trip");

process.env.JWT_SECRET = "travelmate-ai-test-secret";
process.env.AI_BASE_URL = "https://ai.example.test/openai/v1";
process.env.AI_MODEL = "test-model";
process.env.AI_API_KEY = "test-api-key";

const aiRoutes = require("../routes/aiRoutes");

function queryResult(value) {
  return {
    select() {
      return this;
    },
    sort() {
      return this;
    },
    limit() {
      return this;
    },
    lean: async () => value,
  };
}

test("AI routes use the configured server provider and role-owned data", async (t) => {
  const originalFetch = global.fetch;
  const originalTripFind = Trip.find;
  const originalServiceFind = Service.find;
  const originalBookingAggregate = Booking.aggregate;
  const providerId = new mongoose.Types.ObjectId();
  const observedPrompts = [];
  const observedProviderQueries = [];

  Trip.find = (query) => {
    assert.equal(String(query.traveller), String(providerId));
    return queryResult([
      {
        title: "Coorg break",
        destination: "Coorg",
        budget: 10000,
        preferences: ["nature"],
      },
    ]);
  };
  Service.find = (query) => {
    if (query.provider) observedProviderQueries.push(query);
    return queryResult([
      {
        title: query.provider ? "Provider-owned stay" : "Verified Coorg walk",
        destination: "Coorg",
        price: 500,
      },
    ]);
  };
  Booking.aggregate = async (pipeline) => {
    const match = pipeline[0].$match.provider;
    assert.equal(String(match), String(providerId));
    assert.ok(match instanceof mongoose.Types.ObjectId);
    return [{ _id: "pending", count: 2 }];
  };
  global.fetch = async (url, options) => {
    assert.equal(url.href, "https://ai.example.test/openai/v1/chat/completions");
    assert.equal(options.headers.Authorization, "Bearer test-api-key");
    const payload = JSON.parse(options.body);
    assert.equal(payload.model, "test-model");
    observedPrompts.push(payload.messages[0].content);
    return {
      ok: true,
      json: async () => ({
        choices: [{ message: { content: "Grounded test reply." } }],
      }),
    };
  };

  const app = express();
  app.use(express.json());
  app.use("/api/ai", aiRoutes);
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
    Trip.find = originalTripFind;
    Service.find = originalServiceFind;
    Booking.aggregate = originalBookingAggregate;
    global.fetch = originalFetch;
  });
  await new Promise((resolve) => server.once("listening", resolve));

  const baseUrl = `http://127.0.0.1:${server.address().port}/api/ai`;
  const travellerToken = jwt.sign(
    { userId: String(providerId), role: "traveller" },
    process.env.JWT_SECRET
  );
  const travellerResponse = await originalFetch(`${baseUrl}/traveller-companion`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${travellerToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ messages: [{ role: "user", content: "Plan my trip." }] }),
  });
  assert.equal(travellerResponse.status, 200);
  assert.deepEqual(await travellerResponse.json(), {
    success: true,
    reply: "Grounded test reply.",
  });
  assert.match(observedPrompts[0], /Verified Coorg walk/);
  assert.match(observedPrompts[0], /Coorg break/);

  const providerToken = jwt.sign(
    { userId: String(providerId), role: "provider" },
    process.env.JWT_SECRET
  );
  const providerResponse = await originalFetch(`${baseUrl}/provider-assistant`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${providerToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ messages: [{ role: "user", content: "How are bookings?" }] }),
  });
  assert.equal(providerResponse.status, 200);
  assert.match(observedPrompts[1], /Provider-owned stay/);
  assert.match(observedPrompts[1], /"pending":2/);
  assert.equal(observedProviderQueries.length, 1);

  const descriptionResponse = await originalFetch(`${baseUrl}/listing-description`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${providerToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      title: "Coorg walk",
      category: "activity",
      destination: "Coorg",
      price: 500,
      capacity: 4,
      facilities: ["local guide"],
    }),
  });
  assert.equal(descriptionResponse.status, 200);
  assert.deepEqual(await descriptionResponse.json(), {
    success: true,
    description: "Grounded test reply.",
  });

  const forbiddenResponse = await originalFetch(`${baseUrl}/provider-assistant`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${travellerToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ messages: [{ role: "user", content: "Show provider data." }] }),
  });
  assert.equal(forbiddenResponse.status, 403);
});
