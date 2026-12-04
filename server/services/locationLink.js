function invalidLocationLink() {
  const error = new Error(
    "Enter a full Google Maps, OpenStreetMap, Apple Maps, or Bing Maps location link."
  );
  error.status = 400;
  return error;
}

function isSupportedHost(hostname) {
  const host = hostname.toLowerCase();
  return (
    host === "google.com" ||
    host.endsWith(".google.com") ||
    host === "google.co.in" ||
    host.endsWith(".google.co.in") ||
    host === "google.co.uk" ||
    host.endsWith(".google.co.uk") ||
    host === "maps.app.goo.gl" ||
    host === "goo.gl" ||
    host === "openstreetmap.org" ||
    host.endsWith(".openstreetmap.org") ||
    host === "osm.org" ||
    host.endsWith(".osm.org") ||
    host === "maps.apple.com" ||
    host === "bing.com" ||
    host.endsWith(".bing.com")
  );
}

function parseCoordinates(value) {
  if (typeof value !== "string") return null;
  const match = value.match(
    /(-?\d{1,2}(?:\.\d+)?)\s*[,~]\s*(-?\d{1,3}(?:\.\d+)?)/
  );
  if (!match) return null;

  const latitude = Number(match[1]);
  const longitude = Number(match[2]);
  if (
    !Number.isFinite(latitude) ||
    !Number.isFinite(longitude) ||
    latitude < -90 ||
    latitude > 90 ||
    longitude < -180 ||
    longitude > 180
  ) {
    return null;
  }
  return { latitude, longitude };
}

function parseLocationLink(value) {
  if (typeof value !== "string" || value.trim().length > 2048) {
    throw invalidLocationLink();
  }

  let url;
  try {
    url = new URL(value.trim());
  } catch {
    throw invalidLocationLink();
  }
  if (
    !["http:", "https:"].includes(url.protocol) ||
    url.port ||
    url.username ||
    url.password ||
    !isSupportedHost(url.hostname)
  ) {
    throw invalidLocationLink();
  }

  const host = url.hostname.toLowerCase();
  const isOpenStreetMap =
    host === "openstreetmap.org" ||
    host.endsWith(".openstreetmap.org") ||
    host === "osm.org" ||
    host.endsWith(".osm.org");
  const hashMap = url.hash.match(/#map=\d+\/(-?\d+(?:\.\d+)?)\/(-?\d+(?:\.\d+)?)/);
  const atCoordinates = url.href.match(
    /@(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)/
  );
  const dataCoordinates = url.href.match(
    /!3d(-?\d+(?:\.\d+)?)!4d(-?\d+(?:\.\d+)?)/
  );
  const coordinates =
    (isOpenStreetMap && hashMap
      ? parseCoordinates(`${hashMap[1]},${hashMap[2]}`)
      : null) ||
    (isOpenStreetMap && url.searchParams.has("mlat") && url.searchParams.has("mlon")
      ? parseCoordinates(
          `${url.searchParams.get("mlat")},${url.searchParams.get("mlon")}`
        )
      : null) ||
    parseCoordinates(url.searchParams.get("ll")) ||
    parseCoordinates(url.searchParams.get("cp")) ||
    parseCoordinates(url.searchParams.get("q")) ||
    parseCoordinates(url.searchParams.get("query")) ||
    parseCoordinates(url.searchParams.get("center")) ||
    parseCoordinates(url.searchParams.get("destination")) ||
    parseCoordinates(url.pathname) ||
    parseCoordinates(url.hash) ||
    (atCoordinates
      ? parseCoordinates(`${atCoordinates[1]},${atCoordinates[2]}`)
      : null) ||
    (dataCoordinates
      ? parseCoordinates(`${dataCoordinates[1]},${dataCoordinates[2]}`)
      : null);

  let placeQuery =
    url.searchParams.get("query") ||
    url.searchParams.get("q") ||
    url.searchParams.get("where") ||
    "";
  if (!placeQuery) {
    const placeMatch = url.pathname.match(/\/maps\/(?:place|search)\/([^/]+)/i);
    if (placeMatch) {
      try {
        placeQuery = decodeURIComponent(placeMatch[1].replace(/\+/g, " "));
      } catch {
        throw invalidLocationLink();
      }
    }
  }

  placeQuery = placeQuery.trim();
  if (placeQuery.length > 200) throw invalidLocationLink();
  if (!coordinates && !placeQuery) throw invalidLocationLink();

  return { coordinates, placeQuery };
}

function isShortGoogleLink(url) {
  const host = url.hostname.toLowerCase();
  return host === "maps.app.goo.gl" || host === "goo.gl";
}

async function resolveLocationLink(value) {
  if (typeof value !== "string" || value.trim().length > 2048) {
    throw invalidLocationLink();
  }

  let url;
  try {
    url = new URL(value.trim());
  } catch {
    throw invalidLocationLink();
  }

  if (!isShortGoogleLink(url)) return parseLocationLink(value);
  if (url.protocol !== "https:" || url.port || url.username || url.password) {
    throw invalidLocationLink();
  }

  for (let redirects = 0; redirects < 5; redirects += 1) {
    let response;
    try {
      response = await fetch(url, {
        redirect: "manual",
        headers: { "User-Agent": "TravelMate/1.0 (map link resolution)" },
        signal: AbortSignal.timeout(10000),
      });
    } catch {
      const error = new Error("Could not open this map link. Please try again.");
      error.status = 503;
      throw error;
    }

    if (response.status < 300 || response.status >= 400) {
      await response.body?.cancel();
      return parseLocationLink(url.href);
    }

    const location = response.headers.get("location");
    await response.body?.cancel();
    if (!location) break;

    try {
      url = new URL(location, url);
    } catch {
      throw invalidLocationLink();
    }
    if (
      url.protocol !== "https:" ||
      url.port ||
      url.username ||
      url.password ||
      !isSupportedHost(url.hostname) ||
      (isShortGoogleLink(url) && url.hostname !== "maps.app.goo.gl")
    ) {
      throw invalidLocationLink();
    }
    if (!isShortGoogleLink(url)) return parseLocationLink(url.href);
  }

  throw invalidLocationLink();
}

module.exports = { parseLocationLink, resolveLocationLink };
