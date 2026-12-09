"use client";

import MapPreview from "@/components/Map/MapPreview";
import { toPoint } from "@/lib/geo";

// DeliveryRouteMap is the owner's map of an order: the pharmacy and, for a delivery with a pin, the
// customer's pin with the route from the pharmacy to it. Nothing shows without any pin.
export default function DeliveryRouteMap({ order }) {
  const store = toPoint(order.pharmacy_latitude, order.pharmacy_longitude);
  const isDelivery = order.fulfillment_method?.toLowerCase() === "delivery";
  const home = isDelivery ? toPoint(order.delivery_latitude, order.delivery_longitude) : null;

  const markers = [];
  if (store) markers.push({ id: "store", point: store, kind: "pharmacy", label: order.pharmacy || "Your pharmacy" });
  if (home) markers.push({ id: "home", point: home, kind: "customer", label: "Customer's delivery pin" });
  if (markers.length === 0) return null;

  return (
    <div className="space-y-1.5">
      <MapPreview
        className="h-48"
        title={home ? "Route to the customer" : "Your pharmacy"}
        markers={markers}
        route={home && store ? { from: store, to: home } : null}
      />
      {isDelivery && !home && (
        <p className="text-xs text-gray-400">The customer did not pin this address on the map.</p>
      )}
    </div>
  );
}
