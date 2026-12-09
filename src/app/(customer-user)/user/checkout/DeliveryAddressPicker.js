import Link from "next/link";
import MapPreview from "@/components/Map/MapPreview";
import { pointFromLink, toPoint } from "@/lib/geo";

// DeliveryAddressPicker lets the customer choose one of their saved addresses for a delivery.
// onSelect gets the chosen address; with none saved, it links to the account page to add one.
// The chosen address's map pin shows under the list.
export default function DeliveryAddressPicker({ loading, addresses, selectedAddress, onSelect }) {
  const chosen = addresses.find((a) => a.id === selectedAddress);
  const pin = chosen && (toPoint(chosen.latitude, chosen.longitude) || pointFromLink(chosen.google_map_link));

  return (
    <section className="bg-white p-6 rounded-2xl border shadow-sm">
      <h2 className="font-bold mb-4">Delivery Address</h2>

      <div className="space-y-3">
        {/* LOADING SKELETON */}
        {loading &&
          [1, 2, 3].map((i) => (
            <div key={i} className="p-4 rounded-xl border border-slate-200 animate-pulse space-y-2">
              <div className="h-4 bg-slate-200 rounded w-1/3"></div>
              <div className="h-3 bg-slate-200 rounded w-2/3"></div>
              <div className="h-3 bg-slate-200 rounded w-full"></div>
            </div>
          ))}

        {/* EMPTY STATE */}
        {!loading && addresses.length === 0 && (
          <div className="text-center py-6 space-y-2">
            <p className="text-slate-500 text-sm">You have no delivery address yet.</p>
            <Link href="/user/account" className="text-sm font-medium text-pink-500 hover:underline">
              Add an address in your account
            </Link>
          </div>
        )}

        {/* DATA */}
        {!loading &&
          addresses.map((addr) => (
            <label
              key={addr.id}
              className={`block p-4 rounded-xl border cursor-pointer transition ${
                selectedAddress === addr.id ? "border-pink-500 bg-pink-50" : "border-slate-200"
              }`}
            >
              <input
                type="radio"
                name="address"
                className="hidden"
                checked={selectedAddress === addr.id}
                onChange={() => onSelect(addr)}
              />

              <div className="font-semibold flex items-center gap-2">
                {addr.label}
                {Number(addr.is_default) === 1 && (
                  <span className="text-xs text-pink-500">(Default)</span>
                )}
              </div>

              <div className="text-sm text-slate-500">
                {addr.recipient_name} • {addr.phone_number}
              </div>

              <div className="text-xs text-slate-400 mt-1">
                {addr.full_address}, {addr.city}
              </div>
            </label>
          ))}

        {!loading && chosen && pin && (
          <MapPreview
            className="h-40"
            title={`Deliver to ${chosen.label}`}
            markers={[{ id: chosen.id, point: pin, kind: "customer", label: chosen.label }]}
          />
        )}
        {!loading && chosen && !pin && (
          <p className="text-xs text-slate-400">
            This address has no map pin.{" "}
            <Link href="/user/account" className="text-pink-500 hover:underline">
              Pin it in your account
            </Link>{" "}
            to help the pharmacy find you.
          </p>
        )}
      </div>
    </section>
  );
}
