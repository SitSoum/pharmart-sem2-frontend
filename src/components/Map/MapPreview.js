"use client";

import { useState } from "react";
import { Maximize2 } from "lucide-react";
import LazyMap from "./LazyMap";
import MapModal, { RouteSummary } from "./MapModal";

// MapPreview is a small still map with the pins (and the route, if given). Tapping it opens the
// map full screen. markers and route are as MapView takes them; nothing shows without a pin.
export default function MapPreview({ markers = [], route = null, title = "Map", className = "h-44", onMarkerOpen }) {
  const [open, setOpen] = useState(false);
  const [found, setFound] = useState(null);
  if (!markers.some((m) => m.point)) return null;

  return (
    <>
      <div
        role="button"
        tabIndex={0}
        onClick={() => setOpen(true)}
        onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && (e.preventDefault(), setOpen(true))}
        aria-label={`Open ${title} full screen`}
        className={`group relative block w-full cursor-pointer overflow-hidden rounded-2xl border border-slate-200 text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-pink-400 ${className}`}
      >
        <LazyMap className="h-full w-full" markers={markers} route={route} interactive={false} padding={32} onRoute={setFound} />
        <span className="pointer-events-none absolute right-2 top-2 grid h-8 w-8 place-items-center rounded-lg bg-white/95 text-slate-700 shadow-sm transition group-hover:scale-105">
          <Maximize2 size={15} />
        </span>
        {route && found && (
          <span className="pointer-events-none absolute left-2 top-2 rounded-lg bg-white/95 px-2.5 py-1 text-xs text-slate-600 shadow-sm">
            <RouteSummary route={found} />
          </span>
        )}
      </div>
      {open && (
        <MapModal
          title={title}
          markers={markers}
          route={route}
          onClose={() => setOpen(false)}
          onMarkerOpen={onMarkerOpen}
        />
      )}
    </>
  );
}
