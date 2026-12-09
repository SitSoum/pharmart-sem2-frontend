"use client";
import React, { useEffect, useState } from "react";
import { MapPin, Plus, Pencil, Trash2, Check } from "lucide-react";
import api from "@/lib/axios";
import toast from "react-hot-toast";
import Swal from "sweetalert2";
import LocationField from "@/components/Map/LocationField";
import MapPreview from "@/components/Map/MapPreview";
import { osmLink, pointFromLink, toPoint } from "@/lib/geo";

const emptyForm = {
  label: "",
  recipient_name: "",
  phone_number: "",
  full_address: "",
  city: "",
  google_map_link: "",
};

const FIELDS = [
  { name: "label", label: "Label", placeholder: "Home, Work...", required: true },
  { name: "recipient_name", label: "Recipient name", required: true },
  { name: "phone_number", label: "Phone number", placeholder: "+855...", required: true },
  { name: "full_address", label: "Address", placeholder: "House, street, district", required: true },
  { name: "city", label: "City", required: true },
];

// The saved pin of an address: its coordinates, or else the pin in its map link.
const pinOf = (addr) => toPoint(addr.latitude, addr.longitude) || pointFromLink(addr.google_map_link);

// The API's reason for a refused save: the first field error, or its message.
const errorText = (err, fallback) => {
  const errors = err.response?.data?.errors;
  const first = errors && Object.values(errors)[0];
  return (Array.isArray(first) ? first[0] : first) || err.response?.data?.message || fallback;
};

const DeliveryAddressesSection = () => {
  const [addresses, setAddresses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [pin, setPin] = useState(null);

  useEffect(() => {
    // Loaded fresh on every visit: a list kept between visits went stale after changes, and
    // carried over to the next account signed in on the same browser.
    api
      .get("/customer/delivery-address/getDeliveryAddress")
      .then((res) => setAddresses(res.data.data || []))
      .catch(() => toast.error("Failed to load addresses"))
      .finally(() => setLoading(false));
  }, []);

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const openAdd = () => {
    setEditing(null);
    setForm(emptyForm);
    setPin(null);
    setOpen(true);
  };

  const openEdit = (addr) => {
    setEditing(addr);
    setForm({
      ...Object.fromEntries(FIELDS.map((f) => [f.name, addr[f.name] || ""])),
      google_map_link: addr.google_map_link || "",
    });
    setPin(pinOf(addr));
    setOpen(true);
  };

  // A pin from the map picker: saved as an OpenStreetMap link, which the API reads the
  // coordinates from. The looked-up address fills the address and city when they are empty.
  const handlePin = (picked) => {
    if (!picked) {
      setPin(null);
      setForm((f) => ({ ...f, google_map_link: "" }));
      return;
    }
    setPin(picked.point);
    setForm((f) => ({
      ...f,
      google_map_link: osmLink(picked.point),
      full_address: f.full_address || picked.address?.street || picked.address?.label || "",
      city: f.city || picked.address?.city || "",
    }));
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (saving) return;
    setSaving(true);
    try {
      if (editing) {
        const res = await api.put(
          `/customer/delivery-address/updateDeliveryAddress/${editing.id}`,
          form,
        );
        const updated = res.data.data;
        setAddresses((list) => list.map((a) => (a.id === editing.id ? updated : a)));
        toast.success("Address updated");
      } else {
        const res = await api.post("/customer/delivery-address/addDeliveryAddress", form);
        setAddresses((list) => [res.data.data, ...list]);
        toast.success("Address added");
      }
      setOpen(false);
    } catch (err) {
      toast.error(errorText(err, "Could not save the address"));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (addr) => {
    const { isConfirmed } = await Swal.fire({
      icon: "warning",
      title: "Delete this address?",
      text: `${addr.label}: ${addr.full_address}, ${addr.city}`,
      showCancelButton: true,
      confirmButtonText: "Delete",
      confirmButtonColor: "#ef4444",
    });
    if (!isConfirmed) return;

    try {
      await api.delete(`/customer/delivery-address/deleteDeliveryAddress/${addr.id}`);
      setAddresses((list) => list.filter((a) => a.id !== addr.id));
      toast.success("Address deleted");
    } catch (err) {
      toast.error(errorText(err, "Could not delete the address"));
    }
  };

  const setDefault = async (id) => {
    try {
      await api.put(`/customer/delivery-address/setDefault/${id}`);
      setAddresses((list) => list.map((addr) => ({ ...addr, is_default: addr.id === id ? 1 : 0 })));
      toast.success("Default address updated");
    } catch (err) {
      toast.error(errorText(err, "Could not change the default address"));
    }
  };

  return (
    <section className="bg-white rounded-2xl shadow-sm border border-gray-100 p-8">
      {/* HEADER */}
      <div className="flex justify-between items-center mb-6">
        <div className="flex items-center gap-2 text-[#F06292]">
          <MapPin size={20} />
          <h2 className="text-xl font-semibold text-slate-800">Delivery Addresses</h2>
        </div>

        <button
          onClick={openAdd}
          className="flex items-center gap-1 bg-[#F06292] hover:bg-pink-600 text-white text-sm font-medium px-4 py-2 rounded-xl transition-colors"
        >
          <Plus size={16} /> Add Address
        </button>
      </div>

      {/* LIST */}
      <div className="space-y-4">
        {loading &&
          [1, 2].map((i) => (
            <div key={i} className="p-5 rounded-2xl border bg-gray-100 animate-pulse" />
          ))}

        {!loading && addresses.length === 0 && (
          <p className="text-sm text-gray-500">
            No addresses yet. Add one to use delivery at checkout.
          </p>
        )}

        {!loading &&
          addresses.map((addr) => {
            const isDefault = Number(addr.is_default) === 1;
            return (
              <div
                key={addr.id}
                className={`p-5 rounded-2xl ${
                  isDefault
                    ? "border-2 border-pink-200 bg-pink-50/30"
                    : "border border-gray-100 bg-gray-50/50"
                }`}
              >
                <div className="flex justify-between gap-4">
                  <div>
                    <div className="flex items-center gap-2 mb-1">
                      <span className="font-bold">{addr.label}</span>
                      {isDefault && (
                        <span className="bg-[#F06292] text-white text-[10px] px-2 rounded-full">
                          Default
                        </span>
                      )}
                    </div>

                    <p className="text-sm">
                      {addr.recipient_name} · {addr.phone_number}
                    </p>
                    <p className="text-sm text-gray-500">
                      {addr.full_address}, {addr.city}
                    </p>
                    {!pinOf(addr) && (
                      <p className="mt-1 text-xs text-gray-400">No map pin yet</p>
                    )}
                  </div>

                  <div className="flex gap-3 text-gray-400">
                    {!isDefault && (
                      <button
                        onClick={() => setDefault(addr.id)}
                        aria-label="Make default"
                        title="Make default"
                      >
                        <Check className="hover:text-green-500" />
                      </button>
                    )}

                    <button onClick={() => openEdit(addr)} aria-label="Edit" title="Edit">
                      <Pencil className="hover:text-[#F06292]" />
                    </button>

                    <button onClick={() => handleDelete(addr)} aria-label="Delete" title="Delete">
                      <Trash2 className="hover:text-red-500" />
                    </button>
                  </div>
                </div>
                {pinOf(addr) && (
                  <MapPreview
                    className="mt-3 h-28"
                    title={`${addr.label}: ${addr.full_address}`}
                    markers={[{ id: addr.id, point: pinOf(addr), kind: "customer", label: addr.label }]}
                  />
                )}
              </div>
            );
          })}
      </div>

      {/* MODAL */}
      {open && (
        <div className="fixed inset-0 bg-black/30 flex items-center justify-center z-50 p-4">
          <form
            onSubmit={handleSave}
            className="bg-white rounded-2xl p-6 w-full max-w-md space-y-4 max-h-[90vh] overflow-y-auto"
          >
            <h3 className="text-lg font-semibold">{editing ? "Edit Address" : "Add Address"}</h3>

            {FIELDS.map((field) => (
              <label key={field.name} className="block space-y-1">
                <span className="text-sm font-medium text-slate-600">{field.label}</span>
                <input
                  name={field.name}
                  value={form[field.name] || ""}
                  onChange={handleChange}
                  placeholder={field.placeholder}
                  required={field.required}
                  type="text"
                  className="w-full px-4 py-2 rounded-xl border border-gray-200 focus:ring-2 focus:ring-[#F06292] focus:outline-none"
                />
              </label>
            ))}

            <LocationField
              label="Delivery pin"
              kind="customer"
              value={pin}
              onChange={handlePin}
              hint="Helps the pharmacy find you; fills the address if it is empty"
            />

            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setOpen(false)} className="px-4 py-2">
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="bg-[#F06292] text-white px-4 py-2 rounded-xl disabled:opacity-60"
              >
                {saving ? "Saving..." : "Save"}
              </button>
            </div>
          </form>
        </div>
      )}
    </section>
  );
};

export default DeliveryAddressesSection;
