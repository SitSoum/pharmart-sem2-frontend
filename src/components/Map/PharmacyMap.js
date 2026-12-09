"use client";

import { useAuth } from "@/context/AuthContext";
import { pointFromLink, toPoint } from "@/lib/geo";
import MapPreview from "./MapPreview";

// PharmacyMap is the preview of one pharmacy's pin. For a signed-in customer whose default
// address has a pin, it also shows that pin and the route from it to the pharmacy.
// latitude/longitude are the pharmacy's; nothing shows when they are missing.
export default function PharmacyMap({ latitude, longitude, name, className = "h-44" }) {
  const { role, address: saved } = useAuth();
  const store = toPoint(latitude, longitude);
  if (!store) return null;

  const address = role === "CUSTOMER" ? saved : null;
  const home = address ? toPoint(address.latitude, address.longitude) || pointFromLink(address.google_map_link) : null;

  const markers = [{ id: "store", point: store, kind: "pharmacy", label: name || "Pharmacy" }];
  if (home) markers.push({ id: "home", point: home, kind: "customer", label: address.label || "Your address" });

  return (
    <MapPreview
      className={className}
      title={home ? `Route to ${name || "the pharmacy"}` : name || "Pharmacy location"}
      markers={markers}
      route={home ? { from: home, to: store } : null}
    />
  );
}
