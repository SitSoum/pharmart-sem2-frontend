// Where the maps get their data. All three are free OpenStreetMap-based services; each can move to
// a self-hosted server later by setting its NEXT_PUBLIC_* variable, with no code change.

// Map style and vector tiles (OpenFreeMap, no key).
export const MAP_STYLE_URL =
  process.env.NEXT_PUBLIC_MAP_STYLE_URL || "https://tiles.openfreemap.org/styles/liberty";

// Driving routes (OSRM). Requests go to `${ROUTING_URL}/route/v1/driving/...`.
export const ROUTING_URL = process.env.NEXT_PUBLIC_ROUTING_URL || "https://router.project-osrm.org";

// Address search and reverse lookup (Nominatim; the public server allows 1 request per second).
export const GEOCODER_URL = process.env.NEXT_PUBLIC_GEOCODER_URL || "https://nominatim.openstreetmap.org";

// Where a map opens when there is no pin yet: Phnom Penh.
export const DEFAULT_CENTER = { lat: 11.5564, lng: 104.9282 };
