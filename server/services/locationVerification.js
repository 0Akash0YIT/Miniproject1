const crypto = require("node:crypto");
const GeocodeCache = require("../models/GeocodeCache");
const { resolveLocationLink } = require("./locationLink");

const NOMINATIM_URL = "https://nominatim.openstreetmap.org/search";
const CACHE_DURATION_MS = 90 * 24 * 60 * 60 * 1000;
const NEGATIVE_CACHE_DURATION_MS = 24 * 60 * 60 * 1000;
const REQUEST_INTERVAL_MS = 1000;
const inFlight = new Map();
let requestQueue = Promise.resolve();
let lastRequestAt = 0;

function locationError(message, status = 400) {
  const error = new Error(message);
  error.status = status;
  return error;
}

function isPresent(value) {
  return (
    value !== undefined &&
    value !== null &&
    !(typeof value === "string" && value.trim() === "")
  );
}

function parseCoordinates(latitude, longitude) {
  const hasLatitude = isPresent(latitude);
  const hasLongitude = isPresent(longitude);
  if (hasLatitude !== hasLongitude) {
    throw locationError("Provide both map coordinates, or leave both empty.");
  }
  if (!hasLatitude) return null;
  if (
    !["number", "string"].includes(typeof latitude) ||
    !["number", "string"].includes(typeof longitude)
  ) {
    throw locationError("Enter valid map coordinates.");
  }

  const parsedLatitude = Number(latitude);
  const parsedLongitude = Number(longitude);
  if (
    !Number.isFinite(parsedLatitude) ||
    !Number.isFinite(parsedLongitude) ||
    parsedLatitude < -90 ||
    parsedLatitude > 90 ||
    parsedLongitude < -180 ||
    parsedLongitude > 180
  ) {
    throw locationError("Enter valid map coordinates.");
  }
  return { latitude: parsedLatitude, longitude: parsedLongitude };
}

function queryKey(query) {
  return crypto.createHash("sha256").update(query.toLowerCase()).digest("hex");
}

function enqueueRequest(query, point) {
  const request = requestQueue.then(async () => {
    const waitMs = REQUEST_INTERVAL_MS - (Date.now() - lastRequestAt);
    if (waitMs > 0) {
      await new Promise((resolve) => setTimeout(resolve, waitMs));
    }

    lastRequestAt = Date.now();
    const url = new URL(point ? "/reverse" : "/search", NOMINATIM_URL);
    url.search = new URLSearchParams(
      point
        ? {
            lat: String(point.latitude),
            lon: String(point.longitude),
            format: "jsonv2",
            zoom: "18",
          }
        : {
            q: query,
            format: "jsonv2",
            limit: "1",
          }
    );

    let response;
    try {
      response = await fetch(url, {
        headers: {
          "User-Agent": "TravelMate/1.0 (provider service location verification)",
        },
        signal: AbortSignal.timeout(10000),
      });
    } catch {
      throw locationError(
        "Location verification is temporarily unavailable. Please try again.",
        503
      );
    }

    if (response.status === 404) {
      return { found: false };
    }
    if (!response.ok) {
      throw locationError(
        "Location verification is temporarily unavailable. Please try again.",
        503
      );
    }

    let results;
    try {
      results = await response.json();
    } catch {
      throw locationError(
        "Location verification returned an invalid response. Please try again.",
        503
      );
    }

    const result = point ? results : Array.isArray(results) ? results[0] : null;
    if (!result) {
      return { found: false };
    }

    const bounds = result.boundingbox?.map(Number);
    const location = {
      latitude: Number(result.lat),
      longitude: Number(result.lon),
      displayName: String(result.display_name || query),
    };
    const hasValidBounds =
      point ||
      (Array.isArray(bounds) &&
        bounds.length === 4 &&
        bounds.every(Number.isFinite));
    if (
      !Number.isFinite(location.latitude) ||
      !Number.isFinite(location.longitude) ||
      !hasValidBounds
    ) {
      throw locationError(
        "Location verification returned invalid coordinates. Please try again.",
        503
      );
    }

    return {
      found: true,
      ...location,
      south: bounds?.[0],
      north: bounds?.[1],
      west: bounds?.[2],
      east: bounds?.[3],
    };
  });

  requestQueue = request.then(
    () => undefined,
    () => undefined
  );
  return request;
}

async function lookupLocation(query, point) {
  const cacheQuery = point
    ? `reverse:${point.latitude.toFixed(6)},${point.longitude.toFixed(6)}`
    : `search:${query}`;
  const key = queryKey(cacheQuery);
  const cached = await GeocodeCache.findOne({
    queryKey: key,
    expiresAt: { $gt: new Date() },
  }).lean();
  if (cached) return cached;

  if (inFlight.has(key)) return inFlight.get(key);

  const lookup = enqueueRequest(query, point)
    .then(async (result) => {
      const cacheEntry = {
        queryKey: key,
        query: cacheQuery,
        ...result,
        expiresAt: new Date(
          Date.now() +
            (result.found ? CACHE_DURATION_MS : NEGATIVE_CACHE_DURATION_MS)
        ),
      };
      try {
        await GeocodeCache.create(cacheEntry);
      } catch (error) {
        if (error.code !== 11000) throw error;
      }

      return result;
    })
    .finally(() => inFlight.delete(key));
  inFlight.set(key, lookup);
  return lookup;
}

async function verifyServiceLocation({
  destination,
  address,
  locationLink,
  latitude,
  longitude,
}) {
  const parsedLink = locationLink
    ? await resolveLocationLink(locationLink)
    : null;
  const point = parsedLink
    ? parsedLink.coordinates
    : parseCoordinates(latitude, longitude);
  const query = [parsedLink?.placeQuery || address, destination]
    .map((value) => String(value || "").trim())
    .filter(Boolean)
    .join(", ");
  if (!query && !point) {
    throw locationError("Enter a destination, address, or map link to verify the location.");
  }
  if (query.length > 322) {
    throw locationError("The destination and address are too long to verify.");
  }

  const result = await lookupLocation(query, point);
  if (!result.found) {
    throw locationError(
      "Could not verify this location. Check the destination or address and try again."
    );
  }

  return {
    latitude: point?.latitude ?? result.latitude,
    longitude: point?.longitude ?? result.longitude,
    verifiedLocation: result.displayName,
  };
}

module.exports = verifyServiceLocation;
