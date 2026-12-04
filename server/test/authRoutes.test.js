const assert = require("node:assert/strict");
const { test } = require("node:test");
const express = require("express");

process.env.JWT_SECRET = "travelmate-test-secret";
process.env.SMTP_HOST = "";
process.env.SMTP_USER = "";
process.env.SMTP_PASS = "";
process.env.EMAIL_FROM = "";

const authRoutes = require("../routes/authRoutes");

test("password recovery reports that SMTP must be configured", async (t) => {
  const app = express();
  app.use(express.json());
  app.use("/api/auth", authRoutes);
  const server = app.listen(0, "127.0.0.1");
  await new Promise((resolve) => server.once("listening", resolve));
  t.after(() => new Promise((resolve, reject) => {
    server.close((error) => (error ? reject(error) : resolve()));
  }));

  const response = await fetch(`http://127.0.0.1:${server.address().port}/api/auth/forgot-password`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email: "traveller@example.com" }),
  });
  assert.equal(response.status, 503);
  const result = await response.json();
  assert.equal(result.success, false);
  assert.match(result.message, /not configured/i);
  assert.equal(Object.hasOwn(result, "token"), false);
});
