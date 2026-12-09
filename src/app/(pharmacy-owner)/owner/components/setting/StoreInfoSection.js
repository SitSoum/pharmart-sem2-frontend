"use client";

import { Store, ImagePlus, ImageOff } from "lucide-react";
import { InputField } from "./InputField";
import LocationField from "@/components/Map/LocationField";

const getLogoUrl = (logo) => {
  if (!logo) return null;
  if (logo.startsWith("http")) return logo;
  return `${process.env.NEXT_PUBLIC_STORAGE_URL}/storage/${logo}`;
};

// StoreInfoSection is the "Store Information" card of the owner settings: the profile fields, the
// store's map pin and the logo. The page keeps the state and does the saving.
export function StoreInfoSection({
  setting,
  pin,
  onChange,
  onPin,
  onSaveProfile,
  savingProfile,
  onLogoChange,
  onUploadLogo,
  savingLogo,
}) {
  return (
    <div className="rounded-3xl border border-gray-200 bg-white p-6 shadow-sm">
      <div className="mb-6 flex items-center gap-3">
        <div className="rounded-full bg-pink-100 p-2 text-pink-500">
          <Store size={16} />
        </div>

        <h2 className="text-lg font-semibold text-gray-800">Store Information</h2>
      </div>

      <div className="space-y-5">
        <InputField label="Pharmacy Name" name="pharmacy_name" value={setting.pharmacy_name} onChange={onChange} required />

        <InputField label="Owner Name" name="owner_name" value={setting.owner_name} onChange={onChange} required />

        <InputField label="Store Address" name="address" value={setting.address} onChange={onChange} required />

        <InputField label="City" name="city" value={setting.city} onChange={onChange} required />

        {/* Store location: customers see this pin and the route to it */}
        <LocationField
          label="Store location"
          kind="pharmacy"
          value={pin}
          onChange={onPin}
          removable={false}
          hint="Customers see this pin and the route to your store"
        />

        <InputField label="Phone Number" name="phone_number" value={setting.phone_number} onChange={onChange} required />

        <InputField
          label="Public Email and Notification Email"
          name="displayable_email"
          value={setting.displayable_email}
          onChange={onChange}
          required
        />

        <button
          onClick={onSaveProfile}
          disabled={savingProfile}
          className="rounded-xl bg-pink-500 px-6 py-3 mt-2 text-white disabled:opacity-50"
        >
          {savingProfile ? "Saving..." : "Save Profile"}
        </button>

        {/* Logo */}
        <div>
          <label className="mb-3 block text-sm font-medium text-gray-700">Logo</label>

          <div className="flex items-center gap-4">
            {setting.logo ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={getLogoUrl(setting.logo)} alt="Store Logo" className="h-16 w-16 rounded-2xl object-cover border" />
            ) : (
              <div className="flex h-16 w-16 items-center justify-center rounded-2xl border bg-pink-50">
                <ImageOff size={24} className="text-pink-400" />
              </div>
            )}

            <label className="flex h-16 flex-1 cursor-pointer items-center justify-between rounded-2xl border border-gray-200 px-5 hover:bg-gray-50">
              <div className="flex items-center gap-3">
                <ImagePlus size={18} className="text-gray-400" />

                <div>
                  <p className="text-sm font-medium text-gray-700">Replace image</p>
                  <p className="text-xs text-gray-400">PNG, JPG up to 2 MB</p>
                </div>
              </div>

              <input type="file" hidden accept="image/*" onChange={onLogoChange} />
            </label>
          </div>
        </div>
      </div>

      <button
        onClick={onUploadLogo}
        disabled={savingLogo}
        className="rounded-xl bg-pink-500 px-6 py-3 mt-4 text-white disabled:opacity-50"
      >
        {savingLogo ? "Uploading..." : "Save Logo"}
      </button>
    </div>
  );
}
