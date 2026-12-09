"use client";

import { useState } from "react";
import { MapPin } from "lucide-react";
import LocationPicker from "./LocationPicker";
import MapPreview from "./MapPreview";

// LocationField is the map pin of a form: a "Pin on map" button, or, once pinned, a preview with
// "Change pin" and "Remove". onChange gets {point, address} from the picker, or null on remove.
// kind is the pin's look on the preview ("customer" or "pharmacy"); removable: false hides "Remove".
export default function LocationField({ label = "Map pin", value, onChange, kind = "place", hint, removable = true }) {
  const [picking, setPicking] = useState(false);

  return (
    <div className="space-y-2">
      <span className="block text-sm font-medium text-slate-600">{label}</span>
      {value ? (
        <>
          <MapPreview className="h-36" title={label} markers={[{ id: "pin", point: value, kind }]} />
          <div className="flex items-center justify-between text-sm">
            <button type="button" onClick={() => setPicking(true)} className="font-medium text-pink-500 hover:underline">
              Change pin
            </button>
            {removable && (
              <button type="button" onClick={() => onChange(null)} className="text-slate-400 hover:text-red-500">
                Remove
              </button>
            )}
          </div>
        </>
      ) : (
        <button
          type="button"
          onClick={() => setPicking(true)}
          className="flex w-full items-center gap-3 rounded-xl border border-dashed border-slate-300 px-4 py-3 text-left text-sm text-slate-600 transition hover:border-pink-400 hover:bg-pink-50/40"
        >
          <span className="rounded-full bg-pink-100 p-2 text-pink-500">
            <MapPin size={16} />
          </span>
          <span>
            <span className="block font-medium text-slate-800">Pin on map</span>
            {hint && <span className="block text-xs text-slate-500">{hint}</span>}
          </span>
        </button>
      )}
      {picking && (
        <LocationPicker
          initial={value}
          title={label}
          onClose={() => setPicking(false)}
          onConfirm={(picked) => {
            setPicking(false);
            onChange(picked);
          }}
        />
      )}
    </div>
  );
}
