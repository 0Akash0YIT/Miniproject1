const assert = require("node:assert/strict");
const { test } = require("node:test");
const GeocodeCache = require("../models/GeocodeCache");
const verifyServiceLocation = require("../services/locationVerification");

test("verifies and caches provider locations before publishing", async () => {
  const originalFindOne = GeocodeCache.findOne;
  const originalCreate = GeocodeCache.create;
  const originalFetch = global.fetch;
  const cache = new Map();
  let fetchCount = 0;

  GeocodeCache.findOne = (filter) => ({
    lean: async () => cache.get(filter.queryKey) || null,
  });
  GeocodeCache.create = async (entry) => {
    cache.set(entry.queryKey, entry);
    return entry;
  };
  global.fetch = async (url, options) => {
    fetchCount += 1;
    assert.match(options.headers["User-Agent"], /^TravelMate\//);
    if (url.pathname.endsWith("/reverse")) {
      if (
        url.searchParams.get("lat") !== "12.4244" ||
        url.searchParams.get("lon") !== "75.7382"
      ) {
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
    }
    assert.match(url.searchParams.get("q"), /Madikeri, Coorg/);
    return {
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

  try {
    const location = await verifyServiceLocation({
      address: "Madikeri",
      destination: "Coorg",
      latitude: "12.4244",
      longitude: "75.7382",
    });
    assert.deepEqual(location, {
      latitude: 12.4244,
      longitude: 75.7382,
      verifiedLocation: "Madikeri, Karnataka, India",
    });

    const geocodedLocation = await verifyServiceLocation({
      address: "Madikeri",
      destination: "Coorg",
    });
    assert.deepEqual(geocodedLocation, {
      latitude: 12.4244,
      longitude: 75.7382,
      verifiedLocation: "Madikeri, Karnataka, India",
    });

    await assert.rejects(
      verifyServiceLocation({
        address: "Madikeri",
        destination: "Coorg",
        latitude: "10",
        longitude: "10",
      }),
      (error) => error.status === 400 && /could not verify/i.test(error.message)
    );
    assert.equal(fetchCount, 3);
  } finally {
    GeocodeCache.findOne = originalFindOne;
    GeocodeCache.create = originalCreate;
    global.fetch = originalFetch;
  }
});

test("requires both coordinates when a provider enters a map pin", async () => {
  await assert.rejects(
    verifyServiceLocation({
      destination: "Coorg",
      latitude: "12.4",
    }),
    (error) => error.status === 400 && /both map coordinates/i.test(error.message)
  );
});
