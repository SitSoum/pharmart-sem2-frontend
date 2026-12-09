import { GEOCODER_URL, ROUTING_URL } from "./mapConfig";

// A {lat, lng} point from two values that may be strings (decimal columns come back as text);
// null when either is missing or out of range.
export function toPoint(lat, lng) {
  if (lat === null || lat === undefined || lat === "" || lng === null || lng === undefined || lng === "") {
    return null;
  }
  const a = Number(lat);
  const b = Number(lng);
  if (!Number.isFinite(a) || !Number.isFinite(b) || Math.abs(a) > 90 || Math.abs(b) > 180) return null;
  if (a === 0 && b === 0) return null;
  return { lat: a, lng: b };
}

// The link the map pickers save: the API reads the pin back from mlat/mlon.
export function osmLink(point) {
  const lat = point.lat.toFixed(6);
  const lng = point.lng.toFixed(6);
  return `https://www.openstreetmap.org/?mlat=${lat}&mlon=${lng}#map=17/${lat}/${lng}`;
}

// The pin in a saved map link: an OSM pin link, or a full Google Maps link. Short Google links
// hold no coordinates, so they give null (the API expands those when saving).
export function pointFromLink(link) {
  if (!link) return null;
  const patterns = [
    /[?&]mlat=(-?\d+(?:\.\d+)?)&mlon=(-?\d+(?:\.\d+)?)/,
    /!3d(-?\d+\.\d+)!4d(-?\d+\.\d+)/,
    /@(-?\d+\.\d+),(-?\d+\.\d+)/,
    /[?&]q=(-?\d+\.\d+),(-?\d+\.\d+)/,
  ];
  for (const re of patterns) {
    const m = String(link).match(re);
    if (m) return toPoint(m[1], m[2]);
  }
  return null;
}

// Directions on openstreetmap.org, for opening the route outside the app.
export function osmDirectionsLink(from, to) {
  return `https://www.openstreetmap.org/directions?engine=fossgis_osrm_car&route=${from.lat}%2C${from.lng}%3B${to.lat}%2C${to.lng}`;
}

// "850 m" or "4.3 km".
export function formatDistance(meters) {
  if (meters < 1000) return `${Math.round(meters / 10) * 10} m`;
  return `${(meters / 1000).toFixed(meters < 10000 ? 1 : 0)} km`;
}

// "6 min" or "1 h 20 min".
export function formatDuration(seconds) {
  const minutes = Math.max(1, Math.round(seconds / 60));
  if (minutes < 60) return `${minutes} min`;
  const rest = minutes % 60;
  return rest ? `${Math.floor(minutes / 60)} h ${rest} min` : `${Math.floor(minutes / 60)} h`;
}

// Straight-line distance in meters, for when no driving route can be found.
export function straightDistance(a, b) {
  const rad = Math.PI / 180;
  const dLat = (b.lat - a.lat) * rad;
  const dLng = (b.lng - a.lng) * rad;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(dLng / 2) ** 2;
  return 2 * 6371000 * Math.asin(Math.sqrt(h));
}

// The public Nominatim server allows one request per second from an app, so every call waits
// its turn here. The browser sends the site as the referer, as its usage policy asks.
let nominatimQueue = Promise.resolve();
let lastNominatimCall = 0;

function nominatimTurn() {
  const turn = nominatimQueue.then(async () => {
    const wait = lastNominatimCall + 1000 - Date.now();
    if (wait > 0) await new Promise((resolve) => setTimeout(resolve, wait));
    lastNominatimCall = Date.now();
  });
  nominatimQueue = turn.catch(() => {});
  return turn;
}

async function nominatim(path, params, signal) {
  await nominatimTurn();
  if (signal?.aborted) throw new DOMException("Aborted", "AbortError");
  const query = new URLSearchParams({ format: "jsonv2", ...params });
  const res = await fetch(`${GEOCODER_URL}/${path}?${query}`, {
    signal,
    referrerPolicy: "strict-origin-when-cross-origin",
  });
  if (!res.ok) throw new Error(`Address lookup failed (${res.status})`);
  return res.json();
}

const language = () => (typeof navigator !== "undefined" && navigator.language) || "en";

// Places matching the typed text, nearest the map centre first.
// Out: [{id, name, detail, point}].
export async function searchPlaces(text, near, signal) {
  const params = { q: text, limit: "6", "accept-language": language() };
  if (near) {
    const d = 0.5;
    params.viewbox = `${near.lng - d},${near.lat + d},${near.lng + d},${near.lat - d}`;
  }
  const rows = await nominatim("search", params, signal);
  return rows.map((row) => {
    const [name, ...rest] = String(row.display_name || "").split(", ");
    return { id: row.place_id, name, detail: rest.join(", "), point: toPoint(row.lat, row.lon) };
  }).filter((row) => row.point);
}

// The address at a point.
// Out: {label, street, city}, or null when nothing is there.
export async function reverseLookup(point, signal) {
  const row = await nominatim(
    "reverse",
    { lat: String(point.lat), lon: String(point.lng), zoom: "18", "accept-language": language() },
    signal,
  );
  if (!row || row.error) return null;
  const a = row.address || {};
  const street = [a.house_number, a.road].filter(Boolean).join(" ");
  const area = a.suburb || a.quarter || a.neighbourhood || a.village || "";
  return {
    label: row.display_name || "",
    street: [row.name && row.name !== a.road ? row.name : "", street, area].filter(Boolean).join(", "),
    city: a.city || a.town || a.municipality || a.state || "",
  };
}

// Routes already fetched, so the preview and the full-screen map share one request.
const routeCache = new Map();

// The driving route between two points.
// Out: {geometry (GeoJSON LineString), distance (m), duration (s), straight: false}, or a straight
// line with straight: true when no route is found.
export async function fetchRoute(from, to, signal) {
  const key = [from.lat, from.lng, to.lat, to.lng].map((n) => n.toFixed(5)).join(",");
  if (routeCache.has(key)) return routeCache.get(key);
  const straight = {
    geometry: { type: "LineString", coordinates: [[from.lng, from.lat], [to.lng, to.lat]] },
    distance: straightDistance(from, to),
    duration: null,
    straight: true,
  };
  try {
    const res = await fetch(
      `${ROUTING_URL}/route/v1/driving/${from.lng},${from.lat};${to.lng},${to.lat}?overview=full&geometries=geojson`,
      { signal },
    );
    const body = res.ok ? await res.json() : null;
    const route = body?.routes?.[0];
    const out = route
      ? { geometry: route.geometry, distance: route.distance, duration: route.duration, straight: false }
      : straight;
    routeCache.set(key, out);
    return out;
  } catch (err) {
    if (err.name === "AbortError") throw err;
    return straight;
  }
}
