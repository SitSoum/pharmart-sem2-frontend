"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Maximize2 } from "lucide-react";
import LazyMap from "@/components/Map/LazyMap";
import MapModal from "@/components/Map/MapModal";
import { toPoint } from "@/lib/geo";

// PharmaciesMap shows the listed pharmacies as pins, with the visitor's blue dot. A pin opens a
// card linking to the pharmacy; the button opens the map full screen.
// pharmacies: [{id, name, latitude, longitude}].
export default function PharmaciesMap({ pharmacies }) {
  const router = useRouter();
  const [full, setFull] = useState(false);

  const markers = pharmacies
    .map((p) => ({
      id: p.id,
      point: toPoint(p.latitude, p.longitude),
      kind: "pharmacy",
      label: p.name,
      href: `/stores/detail/${p.id}`,
      linkText: "View pharmacy",
    }))
    .filter((m) => m.point);
  if (markers.length === 0) return null;

  const openPharmacy = (marker) => router.push(marker.href);

  return (
    <div className="relative mb-10 h-64 overflow-hidden rounded-2xl border border-slate-200 sm:h-80">
      <LazyMap className="h-full w-full" markers={markers} locate="auto" cooperative onMarkerOpen={openPharmacy} />
      <button
        type="button"
        onClick={() => setFull(true)}
        aria-label="Open the map full screen"
        className="absolute right-3 top-3 z-10 grid h-10 w-10 place-items-center rounded-xl bg-white text-slate-700 shadow-md hover:bg-slate-50"
      >
        <Maximize2 size={16} />
      </button>
      {full && (
        <MapModal
          title="Pharmacies near you"
          markers={markers}
          locate="auto"
          onClose={() => setFull(false)}
          onMarkerOpen={openPharmacy}
        />
      )}
    </div>
  );
}
