"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { ExternalLink, X } from "lucide-react";
import LazyMap from "./LazyMap";
import { formatDistance, formatDuration, osmDirectionsLink } from "@/lib/geo";

const LEGEND = { pharmacy: "Pharmacy", customer: "Delivery pin", place: "Pinned place" };
const DOT = { pharmacy: "bg-pink-500", customer: "bg-slate-900", place: "bg-pink-500" };

// RouteSummary is the "12 min · 4.3 km" line under a route.
export function RouteSummary({ route }) {
  if (!route) return null;
  if (route.straight) {
    return <span>{formatDistance(route.distance)} in a straight line (no road route found)</span>;
  }
  return (
    <span>
      <b className="text-slate-900">{formatDuration(route.duration)}</b> · {formatDistance(route.distance)} by car
    </span>
  );
}

// MapModal shows the map full screen, with the same pins and route as the preview that opened it,
// a button for the blue live-location dot (locate "auto" shows it at once), and a link to the
// route on openstreetmap.org.
export default function MapModal({ title = "Map", markers = [], route = null, locate = "button", onClose, onMarkerOpen }) {
  const [found, setFound] = useState(null);

  useEffect(() => {
    const onKey = (e) => e.key === "Escape" && onClose();
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = overflow;
      window.removeEventListener("keydown", onKey);
    };
  }, [onClose]);

  const kinds = [...new Set(markers.filter((m) => m.point).map((m) => m.kind))];

  return createPortal(
    <div className="fixed inset-0 z-[70] flex flex-col bg-white" role="dialog" aria-modal="true" aria-label={title}>
      <div className="flex items-center justify-between gap-3 border-b border-slate-100 px-4 py-3">
        <h2 className="truncate font-semibold text-slate-800">{title}</h2>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close map"
          className="grid h-10 w-10 place-items-center rounded-full text-slate-600 hover:bg-slate-100"
        >
          <X size={20} />
        </button>
      </div>

      <LazyMap
        className="flex-1"
        markers={markers}
        route={route}
        locate={locate}
        padding={72}
        onRoute={setFound}
        onMarkerOpen={onMarkerOpen}
      />

      {(route || kinds.length > 0) && (
        <div className="flex flex-col gap-2 border-t border-slate-100 px-4 py-3 text-sm text-slate-600 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
            {kinds.map((kind) => (
              <span key={kind} className="inline-flex items-center gap-1.5">
                <span className={`h-2.5 w-2.5 rounded-full ${DOT[kind]}`} />
                {LEGEND[kind]}
              </span>
            ))}
            {route && (found ? <RouteSummary route={found} /> : <span className="text-slate-400">Finding route…</span>)}
          </div>
          {route && (
            <a
              href={osmDirectionsLink(route.from, route.to)}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 font-medium text-pink-500 hover:underline"
            >
              Open directions <ExternalLink size={14} />
            </a>
          )}
        </div>
      )}
    </div>,
    document.body,
  );
}
