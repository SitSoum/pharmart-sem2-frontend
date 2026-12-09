"use client";

import dynamic from "next/dynamic";

// MapView, loaded in the browser only: MapLibre needs WebGL and is too large for first paint.
const LazyMap = dynamic(() => import("./MapView"), {
  ssr: false,
  loading: () => <div className="h-full w-full animate-pulse bg-slate-100" />,
});

export default LazyMap;
