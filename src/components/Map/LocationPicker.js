"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { ArrowLeft, Loader2, MapPin, Search, X } from "lucide-react";
import LazyMap from "./LazyMap";
import { DEFAULT_CENTER } from "@/lib/mapConfig";
import { reverseLookup, searchPlaces } from "@/lib/geo";

// LocationPicker is the full-screen pin picker: the map moves under a fixed centre pin, a search
// box finds places, the locate button jumps to the device, and the address under the pin shows
// below. onConfirm gets {point, address: {label, street, city} | null}.
export default function LocationPicker({ initial = null, title = "Pin the location", onConfirm, onClose }) {
  const mapRef = useRef(null);
  const [center, setCenter] = useState(initial || DEFAULT_CENTER);
  const [moving, setMoving] = useState(false);
  const [place, setPlace] = useState(null);
  const [lookingUp, setLookingUp] = useState(false);
  const [query, setQuery] = useState("");
  const [results, setResults] = useState([]);
  const [searching, setSearching] = useState(false);
  // The name of the result just chosen: shown in the box, but not searched again.
  const chosenName = useRef("");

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

  // The address under the pin, once the map has rested for a moment.
  useEffect(() => {
    const controller = new AbortController();
    const timer = setTimeout(() => {
      setLookingUp(true);
      reverseLookup(center, controller.signal)
        .then((found) => setPlace(found))
        .catch((err) => err.name !== "AbortError" && setPlace(null))
        .finally(() => !controller.signal.aborted && setLookingUp(false));
    }, 600);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [center]);

  // Places matching the search text, after typing pauses.
  useEffect(() => {
    const text = query.trim();
    if (text.length < 3 || text === chosenName.current) {
      setResults([]);
      return;
    }
    const controller = new AbortController();
    const timer = setTimeout(() => {
      setSearching(true);
      searchPlaces(text, mapRef.current ? mapRef.current.getCenter() : center, controller.signal)
        .then(setResults)
        .catch(() => {})
        .finally(() => !controller.signal.aborted && setSearching(false));
    }, 700);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
    // Only the text starts a search; the map centre is read when it runs.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [query]);

  const goTo = (result) => {
    setResults([]);
    chosenName.current = result.name;
    setQuery(result.name);
    mapRef.current?.flyTo({ center: [result.point.lng, result.point.lat], zoom: 17, speed: 1.6 });
  };

  const confirm = () => onConfirm({ point: center, address: place });

  let addressLine = "Move the map to put the pin on the exact spot";
  if (moving) addressLine = "Release to set the pin";
  else if (lookingUp) addressLine = "Finding the address…";
  else if (place?.label) addressLine = place.label;

  return createPortal(
    <div className="fixed inset-0 z-[70] flex flex-col bg-white" role="dialog" aria-modal="true" aria-label={title}>
      <div className="relative flex-1">
        <LazyMap
          className="h-full w-full"
          center={center}
          zoom={initial ? 17 : 13}
          fit={false}
          locate={initial ? "button" : "auto"}
          flyToUser={!initial}
          onReady={(map) => (mapRef.current = map)}
          onMoveStart={() => setMoving(true)}
          onMoveEnd={(c) => {
            setMoving(false);
            // A resize also ends a "move"; only a real change of centre needs a new address.
            setCenter((old) =>
              Math.abs(old.lat - c.lat) < 1e-6 && Math.abs(old.lng - c.lng) < 1e-6 ? old : c,
            );
          }}
        />

        {/* The fixed centre pin: its tip is the map centre. */}
        <div className="pointer-events-none absolute left-1/2 top-1/2 z-10">
          <div className={`pm-center-shadow absolute -left-2 -top-1 h-2 w-4 rounded-full bg-slate-900/30 ${moving ? "is-moving" : ""}`} />
          <svg
            viewBox="0 0 36 44"
            className={`pm-center-pin absolute -left-[18px] -top-[44px] h-11 w-9 drop-shadow-md ${moving ? "is-moving" : ""}`}
            aria-hidden="true"
          >
            <path d="M18 43C17 42 4 30.5 4 18a14 14 0 1 1 28 0c0 12.5-13 24-14 25z" fill="#ec4899" stroke="#fff" strokeWidth="2" />
            <circle cx="18" cy="18" r="5" fill="#fff" />
          </svg>
        </div>

        {/* Back button and search. */}
        <div className="absolute inset-x-3 top-3 z-20 flex gap-2">
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-white text-slate-700 shadow-md hover:bg-slate-50"
          >
            <ArrowLeft size={20} />
          </button>
          <div className="relative flex-1">
            <Search size={18} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search a street or place"
              aria-label="Search a street or place"
              className="h-12 w-full rounded-xl bg-white pl-11 pr-10 text-sm text-slate-800 shadow-md outline-none focus:ring-2 focus:ring-pink-400"
            />
            {searching ? (
              <Loader2 size={18} className="absolute right-3.5 top-1/2 -translate-y-1/2 animate-spin text-slate-400" />
            ) : (
              query && (
                <button
                  type="button"
                  onClick={() => setQuery("")}
                  aria-label="Clear search"
                  className="absolute right-2 top-1/2 grid h-8 w-8 -translate-y-1/2 place-items-center rounded-full text-slate-400 hover:bg-slate-100"
                >
                  <X size={16} />
                </button>
              )
            )}
            {results.length > 0 && (
              <ul className="absolute inset-x-0 top-14 max-h-72 overflow-y-auto rounded-xl bg-white py-1 shadow-lg">
                {results.map((r) => (
                  <li key={r.id}>
                    <button
                      type="button"
                      onClick={() => goTo(r)}
                      className="flex w-full items-start gap-3 px-4 py-2.5 text-left hover:bg-slate-50"
                    >
                      <MapPin size={16} className="mt-0.5 shrink-0 text-slate-400" />
                      <span className="min-w-0">
                        <span className="block truncate text-sm font-medium text-slate-800">{r.name}</span>
                        <span className="block truncate text-xs text-slate-500">{r.detail}</span>
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>

      <div className="space-y-3 border-t border-slate-100 px-4 pb-5 pt-4 sm:px-6">
        <div className="flex items-start gap-3">
          <div className="rounded-full bg-pink-100 p-2 text-pink-500">
            <MapPin size={16} />
          </div>
          <div className="min-w-0">
            <p className="text-xs font-medium uppercase tracking-wide text-slate-400">{title}</p>
            <p className={`line-clamp-2 min-h-[2.5rem] text-sm leading-5 ${place?.label && !moving && !lookingUp ? "text-slate-800" : "text-slate-500"}`}>
              {addressLine}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={confirm}
          disabled={moving}
          className="h-12 w-full rounded-xl bg-pink-500 font-semibold text-white transition hover:bg-pink-600 disabled:opacity-60"
        >
          Confirm this location
        </button>
      </div>
    </div>,
    document.body,
  );
}
