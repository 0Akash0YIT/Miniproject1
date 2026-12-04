const assert = require("node:assert/strict");
const { test } = require("node:test");
const { parseLocationLink } = require("../services/locationLink");

test("parses coordinates and place names from supported map links", () => {
  assert.deepEqual(
    parseLocationLink("https://www.google.com/maps/@12.4244,75.7382,17z"),
    {
      coordinates: { latitude: 12.4244, longitude: 75.7382 },
      placeQuery: "",
    }
  );
  assert.deepEqual(
    parseLocationLink("https://www.google.com/maps/place/Madikeri,+India"),
    { coordinates: null, placeQuery: "Madikeri, India" }
  );
  assert.deepEqual(
    parseLocationLink("https://www.openstreetmap.org/#map=16/12.4244/75.7382"),
    {
      coordinates: { latitude: 12.4244, longitude: 75.7382 },
      placeQuery: "",
    }
  );
  assert.deepEqual(
    parseLocationLink("https://maps.apple.com/?ll=12.4244,75.7382"),
    {
      coordinates: { latitude: 12.4244, longitude: 75.7382 },
      placeQuery: "",
    }
  );
  assert.deepEqual(
    parseLocationLink("https://www.bing.com/maps?cp=12.4244~75.7382"),
    {
      coordinates: { latitude: 12.4244, longitude: 75.7382 },
      placeQuery: "",
    }
  );
});

test("rejects links that are not supported map locations", () => {
  assert.throws(
    () => parseLocationLink("https://example.com/@12.4244,75.7382"),
    (error) => error.status === 400
  );
  assert.throws(
    () => parseLocationLink("javascript:alert(1)"),
    (error) => error.status === 400
  );
});
