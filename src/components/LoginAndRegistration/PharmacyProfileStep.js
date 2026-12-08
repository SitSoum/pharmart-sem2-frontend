import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import api from "@/lib/axios";

import { Store } from "lucide-react";
import { Input } from "../ui/input";
import { StepActions } from "./StepActions";

export function PharmacyProfileStep({ form, setForm, onSaved }) {
  const searchParams = useSearchParams();
  const ownerId = searchParams.get("owner_id");

  const [saving, setSaving] = useState(false);
  const [fetching, setFetching] = useState(true);
  const [error, setError] = useState("");

  // ---------------- LOAD DRAFT ----------------
  useEffect(() => {
    if (!ownerId) return;
    api
      .get(`/owners/${ownerId}/ekyc/getstep1`)
      .then((res) => {
        if (!res.data) return;
        setForm({
          owner_name: res.data.owner_name || "",
          pharmacy_name: res.data.pharmacy_name || "",
          date_of_birth: localDate(res.data.date_of_birth),
          full_address: res.data.full_address || "",
          city: res.data.city || "",
          phone_number: res.data.phone_number || "",
          email: res.data.email || "",
        });
      })
      .catch(() => {})
      .finally(() => setFetching(false));
  }, [ownerId, setForm]);

  // ---------------- VALIDATION ----------------
  const isValid =
    form.owner_name &&
    form.pharmacy_name &&
    form.date_of_birth &&
    form.full_address &&
    form.city &&
    form.phone_number &&
    form.email;

  // ---------------- SAVE ----------------
  const handleSave = async () => {
    setSaving(true);
    setError("");
    try {
      await api.post(`/owners/${ownerId}/ekyc/step1`, form);
      await onSaved?.();
    } catch (err) {
      const errors = err?.response?.data?.errors;
      setError(
        (errors && Object.values(errors)[0]?.[0]) ||
          err?.response?.data?.message ||
          "Could not save your profile. Please try again.",
      );
    } finally {
      setSaving(false);
    }
  };

  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value });

  if (fetching) {
    return (
      <div className="space-y-5 animate-pulse">
        <div className="h-10 w-1/2 bg-gray-100 rounded-lg" />
        {[0, 1, 2, 3, 4].map((i) => (
          <div key={i} className="h-10 bg-gray-100 rounded-lg" />
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* HEADER */}
      <div className="flex items-start gap-3">
        <div className="p-2 bg-pink-50 rounded-lg text-[#F06292]">
          <Store size={20} />
        </div>

        <div>
          <h3 className="font-bold text-lg">Pharmacy profile</h3>

          <p className="text-sm text-slate-500">
            Who runs the pharmacy and where to find it.
          </p>
        </div>
      </div>

      {/* FORM */}
      <div className="grid gap-5">
        <Field label="Owner name" id="owner_name">
          <Input id="owner_name" autoComplete="name" value={form.owner_name} onChange={set("owner_name")} />
        </Field>

        <Field label="Pharmacy name" id="pharmacy_name">
          <Input id="pharmacy_name" autoComplete="organization" value={form.pharmacy_name} onChange={set("pharmacy_name")} />
        </Field>

        <Field label="Date of birth" id="date_of_birth">
          <Input id="date_of_birth" type="date" value={form.date_of_birth} onChange={set("date_of_birth")} />
        </Field>

        <Field label="Pharmacy address" id="full_address">
          <textarea
            id="full_address"
            autoComplete="street-address"
            value={form.full_address}
            onChange={set("full_address")}
            rows={3}
            className="w-full px-3 py-2 text-sm border border-input rounded-md shadow-xs outline-none focus-visible:border-ring focus-visible:ring-ring/50 focus-visible:ring-[3px]"
          />
        </Field>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
          <Field label="City" id="city">
            <Input id="city" autoComplete="address-level2" value={form.city} onChange={set("city")} />
          </Field>

          <Field label="Phone number" id="phone_number">
            <Input id="phone_number" type="tel" autoComplete="tel" value={form.phone_number} onChange={set("phone_number")} />
          </Field>
        </div>

        <Field label="Email" id="email">
          <Input id="email" type="email" autoComplete="email" value={form.email} onChange={set("email")} />
        </Field>
      </div>

      <StepActions
        onNext={handleSave}
        nextLabel="Save & continue"
        disabled={!isValid}
        busy={saving}
        error={error}
      />
    </div>
  );
}

// Field is a labelled form row; every field in this step is required.
function Field({ label, id, children }) {
  return (
    <div className="space-y-1.5">
      <label htmlFor={id} className="text-sm font-medium text-slate-700">
        {label}
      </label>
      {children}
    </div>
  );
}

// localDate turns the API's date (midnight local time sent as UTC, e.g. 1989-12-31T17:00Z
// for 1 Jan 1990 in Phnom Penh) into the yyyy-mm-dd the date input needs.
function localDate(value) {
  if (!value) return "";
  if (!value.includes("T")) return value.slice(0, 10);
  const d = new Date(value);
  const pad = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}
