"use client";

// The one MapLibre map every screen uses. Load it through LazyMap (client only), never directly.
import { useEffect, useRef, useState } from "react";
import maplibregl from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import "./map.css";
import { LocateFixed, Minus, Plus } from "lucide-react";
import toast from "react-hot-toast";
import { DEFAULT_CENTER, MAP_STYLE_URL } from "@/lib/mapConfig";
import { fetchRoute } from "@/lib/geo";

const PIN_PATH = "M18 43C17 42 4 30.5 4 18a14 14 0 1 1 28 0c0 12.5-13 24-14 25z";
const PIN_ICONS = {
  // A medical cross.
  pharmacy: '<path d="M15.5 11h5v4.5H25v5h-4.5V25h-5v-4.5H11v-5h4.5z" fill="#fff"/>',
  // A house.
  customer: '<path d="M18 10.5l-8 6.5v1.8h2V26h4.5v-5h3v5H24v-7.2h2V17z" fill="#fff"/>',
  // A dot.
  place: '<circle cx="18" cy="18" r="5" fill="#fff"/>',
};
const PIN_COLORS = { pharmacy: "#ec4899", customer: "#0f172a", place: "#ec4899" };

// The DOM element of a pin; kind is pharmacy, customer or place.
function pinElement(kind) {
  const el = document.createElement("div");
  el.className = "pm-pin";
  el.innerHTML = `<svg viewBox="0 0 36 44" aria-hidden="true"><path d="${PIN_PATH}" fill="${
    PIN_COLORS[kind] || PIN_COLORS.place
  }" stroke="#fff" stroke-width="2"/>${PIN_ICONS[kind] || PIN_ICONS.place}</svg>`;
  return el;
}

// A popup with the marker's label (as text, never HTML) and, with onOpen, a "View" link.
function popupFor(marker, onOpen) {
  const box = document.createElement("div");
  const title = document.createElement("div");
  title.style.fontWeight = "600";
  title.textContent = marker.label;
  box.appendChild(title);
  if (onOpen && marker.href) {
    const link = document.createElement("a");
    link.href = marker.href;
    link.textContent = marker.linkText || "View";
    link.addEventListener("click", (e) => {
      e.preventDefault();
      onOpen(marker);
    });
    box.appendChild(link);
  }
  return new maplibregl.Popup({ offset: 36, closeButton: false, className: "pm-popup" }).setDOMContent(box);
}

// Moves the camera so every point shows; animate is false for the first view.
function fitPoints(map, points, padding, animate) {
  if (points.length === 0) return;
  const duration = animate ? 700 : 0;
  if (points.length === 1) {
    map.easeTo({ center: [points[0].lng, points[0].lat], zoom: Math.max(map.getZoom(), 15), duration });
    return;
  }
  const bounds = new maplibregl.LngLatBounds();
  points.forEach((p) => bounds.extend([p.lng, p.lat]));
  // Pins stand 44 px above their point, so the top needs that much more room.
  map.fitBounds(bounds, {
    padding: { top: padding + 40, bottom: padding, left: padding, right: padding },
    maxZoom: 16,
    duration,
  });
}

/**
 * markers: [{id, point {lat, lng}, kind: "pharmacy"|"customer"|"place", label?, href?, linkText?}]
 * route: {from, to} points to draw the driving route between, or null.
 * locate: false, "button" (a button starts the blue dot and flies to it) or "auto" (dot at once).
 * flyToUser: with locate "auto", fly to the first position found.
 * fit: false keeps the camera where center/zoom put it (the picker moves it itself).
 * cooperative: a map inside a scrolling page; it pans with two fingers (or ctrl + wheel) only.
 * onReady(map), onMoveStart(), onMoveEnd(center), onRoute(route), onMarkerOpen(marker).
 */
export default function MapView({
  markers = [],
  route = null,
  center = null,
  zoom = 14,
  interactive = true,
  locate = false,
  flyToUser = false,
  fit = true,
  cooperative = false,
  padding = 56,
  onReady,
  onMoveStart,
  onMoveEnd,
  onRoute,
  onMarkerOpen,
  className = "",
}) {
  const containerRef = useRef(null);
  const mapRef = useRef(null);
  const markerObjects = useRef([]);
  const meMarker = useRef(null);
  const flewToUser = useRef(false);
  const fitted = useRef(false);
  const routeLine = useRef(null);
  const handlers = useRef({});
  handlers.current = { onReady, onMoveStart, onMoveEnd, onRoute, onMarkerOpen };

  const [styleReady, setStyleReady] = useState(false);
  // The style paints a plain beige background before the street tiles arrive; a placeholder covers it until then.
  const [tilesReady, setTilesReady] = useState(false);
  const [tracking, setTracking] = useState(locate === "auto");
  const [userPoint, setUserPoint] = useState(null);
  const wantsFly = useRef(locate === "auto" && flyToUser);

  // Create the map once.
  useEffect(() => {
    const start = center || markers[0]?.point || DEFAULT_CENTER;
    const map = new maplibregl.Map({
      container: containerRef.current,
      style: MAP_STYLE_URL,
      center: [start.lng, start.lat],
      zoom,
      interactive,
      cooperativeGestures: cooperative,
      attributionControl: false,
      dragRotate: false,
      pitchWithRotate: false,
      touchPitch: false,
      fadeDuration: 150,
    });
    map.touchZoomRotate.disableRotation();
    // A still preview cannot open MapLibre's attribution box, so it shows a one-line credit instead.
    if (interactive) map.addControl(new maplibregl.AttributionControl({ compact: true }), "bottom-left");
    map.on("load", () => {
      setStyleReady(true);
      handlers.current.onReady?.(map);
    });
    map.once("idle", () => setTilesReady(true));
    map.on("movestart", () => handlers.current.onMoveStart?.());
    map.on("moveend", () => {
      const c = map.getCenter();
      handlers.current.onMoveEnd?.({ lat: c.lat, lng: c.lng });
    });
    mapRef.current = map;
    return () => {
      map.remove();
      mapRef.current = null;
    };
    // The map is built once; later prop changes are applied by the effects below.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const markerKey = JSON.stringify(markers.map((m) => [m.id, m.point?.lat, m.point?.lng, m.kind, m.label]));
  const routeKey = route?.from && route?.to ? JSON.stringify([route.from, route.to]) : "";

  // Pins.
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    markerObjects.current.forEach((m) => m.remove());
    markerObjects.current = markers
      .filter((m) => m.point)
      .map((m) => {
        const marker = new maplibregl.Marker({ element: pinElement(m.kind), anchor: "bottom" })
          .setLngLat([m.point.lng, m.point.lat])
          .addTo(map);
        if (m.label) marker.setPopup(popupFor(m, (x) => handlers.current.onMarkerOpen?.(x)));
        return marker;
      });
    if (fit && !routeKey) {
      fitPoints(map, markers.filter((m) => m.point).map((m) => m.point), padding, fitted.current);
      fitted.current = true;
    }
    // markerKey stands for markers.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [markerKey, fit, padding, routeKey]);

  // The route: a white casing under a pink line; dashed when only a straight line is known.
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !styleReady) return;
    if (!routeKey) {
      if (map.getSource("pm-route")) map.getSource("pm-route").setData({ type: "FeatureCollection", features: [] });
      return;
    }
    const controller = new AbortController();
    fetchRoute(route.from, route.to, controller.signal)
      .then((found) => {
        routeLine.current = found;
        const data = { type: "Feature", properties: {}, geometry: found.geometry };
        if (map.getSource("pm-route")) {
          map.getSource("pm-route").setData(data);
        } else {
          map.addSource("pm-route", { type: "geojson", data });
          map.addLayer({
            id: "pm-route-casing",
            type: "line",
            source: "pm-route",
            layout: { "line-cap": "round", "line-join": "round" },
            paint: { "line-color": "#ffffff", "line-width": 9 },
          });
          map.addLayer({
            id: "pm-route-line",
            type: "line",
            source: "pm-route",
            layout: { "line-cap": "round", "line-join": "round" },
            paint: { "line-color": "#ec4899", "line-width": 5 },
          });
        }
        map.setPaintProperty("pm-route-line", "line-dasharray", found.straight ? [1, 1.5] : [1, 0]);
        if (fit) {
          const points = found.geometry.coordinates.map(([lng, lat]) => ({ lat, lng }));
          fitPoints(map, points, padding, fitted.current);
          fitted.current = true;
        }
        handlers.current.onRoute?.(found);
      })
      .catch(() => {});
    return () => controller.abort();
    // routeKey stands for route.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [routeKey, styleReady, fit, padding]);

  // The blue dot: follows the device while tracking.
  useEffect(() => {
    if (!tracking) return;
    if (!navigator.geolocation) {
      toast.error("This browser cannot share its location");
      return;
    }
    const watch = navigator.geolocation.watchPosition(
      (pos) => setUserPoint({ lat: pos.coords.latitude, lng: pos.coords.longitude }),
      (err) => {
        setTracking(false);
        if (locate === "button" || wantsFly.current) {
          toast.error(err.code === 1 ? "Location permission is off for this site" : "Could not find your location");
        }
        wantsFly.current = false;
      },
      { enableHighAccuracy: true, maximumAge: 10000, timeout: 15000 },
    );
    return () => navigator.geolocation.clearWatch(watch);
  }, [tracking, locate]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !userPoint) return;
    if (!meMarker.current) {
      const el = document.createElement("div");
      el.className = "pm-me";
      meMarker.current = new maplibregl.Marker({ element: el }).setLngLat([userPoint.lng, userPoint.lat]).addTo(map);
    } else {
      meMarker.current.setLngLat([userPoint.lng, userPoint.lat]);
    }
    if (wantsFly.current && !flewToUser.current) {
      flewToUser.current = true;
      wantsFly.current = false;
      map.flyTo({ center: [userPoint.lng, userPoint.lat], zoom: Math.max(map.getZoom(), 16), speed: 1.4 });
    }
  }, [userPoint]);

  useEffect(
    () => () => {
      meMarker.current?.remove();
      meMarker.current = null;
    },
    [],
  );

  const locateMe = () => {
    flewToUser.current = false;
    wantsFly.current = true;
    if (userPoint) {
      flewToUser.current = true;
      wantsFly.current = false;
      mapRef.current?.flyTo({
        center: [userPoint.lng, userPoint.lat],
        zoom: Math.max(mapRef.current.getZoom(), 16),
        speed: 1.4,
      });
    }
    setTracking(true);
  };

  const zoomBy = (step) => mapRef.current?.easeTo({ zoom: mapRef.current.getZoom() + step, duration: 250 });

  return (
    <div className={`relative overflow-hidden bg-slate-100 ${className}`}>
      {/* MapLibre makes this element position: relative, so it is sized by height, not inset. */}
      <div ref={containerRef} className="h-full w-full" />
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute inset-0 z-[5] bg-slate-100 transition-opacity duration-300 motion-reduce:transition-none ${
          tilesReady ? "opacity-0" : "animate-pulse opacity-100 motion-reduce:animate-none"
        }`}
      />
      {!interactive && (
        <span className="pointer-events-none absolute bottom-0 left-0 z-10 rounded-tr-md bg-white/80 px-1.5 py-0.5 text-[10px] text-slate-600">
          OpenFreeMap · © OpenStreetMap
        </span>
      )}
      {interactive && (
        <div className="absolute bottom-8 right-3 z-10 flex flex-col gap-2">
          <div className="hidden sm:flex flex-col overflow-hidden rounded-xl bg-white shadow-md">
            <button
              type="button"
              onClick={() => zoomBy(1)}
              aria-label="Zoom in"
              className="grid h-10 w-10 place-items-center text-slate-700 hover:bg-slate-50"
            >
              <Plus size={18} />
            </button>
            <div className="h-px bg-slate-100" />
            <button
              type="button"
              onClick={() => zoomBy(-1)}
              aria-label="Zoom out"
              className="grid h-10 w-10 place-items-center text-slate-700 hover:bg-slate-50"
            >
              <Minus size={18} />
            </button>
          </div>
          {locate && (
            <button
              type="button"
              onClick={locateMe}
              aria-label="Show my location"
              className={`grid h-10 w-10 place-items-center rounded-xl bg-white shadow-md hover:bg-slate-50 ${
                tracking && userPoint ? "text-blue-600" : "text-slate-700"
              }`}
            >
              <LocateFixed size={18} />
            </button>
          )}
        </div>
      )}
    </div>
  );
}
