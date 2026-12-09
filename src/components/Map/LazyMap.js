"use client";

import dynamic from "next/dynamic";
import { preconnect } from "react-dom";
import { MAP_STYLE_URL } from "@/lib/mapConfig";

// Open the connection to the tile server while the map code is still loading, so the first
// tiles arrive sooner.
if (typeof window !== "undefined") preconnect(new URL(MAP_STYLE_URL).origin, { crossOrigin: "anonymous" });

// MapView, loaded in the browser only: MapLibre needs WebGL and is too large for first paint.
const LazyMap = dynamic(() => import("./MapView"), {
  ssr: false,
  loading: () => <div className="h-full w-full animate-pulse bg-slate-100" />,
});

export default LazyMap;
