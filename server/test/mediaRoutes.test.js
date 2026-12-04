const assert = require("node:assert/strict");
const { test } = require("node:test");
const express = require("express");
const jwt = require("jsonwebtoken");
const fs = require("node:fs/promises");
const path = require("node:path");

process.env.JWT_SECRET = "travelmate-test-secret";

const mediaRoutes = require("../routes/mediaRoutes");

test("uploads validated media and rejects a spoofed content type", async (t) => {
  const app = express();
  app.use("/uploads", express.static(path.join(__dirname, "..", "uploads")));
  app.use("/api", mediaRoutes);

  const server = app.listen(0, "127.0.0.1");
  await new Promise((resolve) => server.once("listening", resolve));
  t.after(() => new Promise((resolve, reject) => {
    server.close((error) => (error ? reject(error) : resolve()));
  }));

  const baseUrl = `http://127.0.0.1:${server.address().port}`;
  const token = jwt.sign(
    { userId: `media-test-${process.pid}`, role: "provider" },
    process.env.JWT_SECRET
  );
  const png = Buffer.from(
    "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jPZsAAAAASUVORK5CYII=",
    "base64"
  );
  let uploadedPath;

  try {
    const form = new FormData();
    form.append("file", new Blob([png], { type: "image/png" }), "tiny.png");
    const response = await fetch(`${baseUrl}/api/media`, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}` },
      body: form,
    });
    assert.equal(response.status, 201);
    const result = await response.json();
    assert.match(result.mediaUrl, /^\/uploads\/[a-f0-9]{32}\.png$/);
    uploadedPath = path.join(__dirname, "..", result.mediaUrl.slice(1));

    const servedMedia = await fetch(`${baseUrl}${result.mediaUrl}`);
    assert.equal(servedMedia.status, 200);
    assert.deepEqual(Buffer.from(await servedMedia.arrayBuffer()), png);

    const invalidForm = new FormData();
    invalidForm.append("file", new Blob(["not a PNG"], { type: "image/png" }), "spoof.png");
    const rejected = await fetch(`${baseUrl}/api/media`, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}` },
      body: invalidForm,
    });
    assert.equal(rejected.status, 415);
  } finally {
    if (uploadedPath) await fs.unlink(uploadedPath);
  }
});
