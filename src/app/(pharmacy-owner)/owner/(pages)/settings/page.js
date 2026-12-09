// app/setting/page.js

"use client";

import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import api from "@/lib/axios";
import { osmLink, pointFromLink, toPoint } from "@/lib/geo";
import { NotificationSetting } from "../../components/setting/NotificationSetting";
import { StoreInfoSection } from "../../components/setting/StoreInfoSection";
import { BusinessHoursSection } from "../../components/setting/BusinessHoursSection";

const DAYS = [
  "monday",
  "tuesday",
  "wednesday",
  "thursday",
  "friday",
  "saturday",
  "sunday",
];

export default function SettingPage() {
  const [loading, setLoading] = useState(true);
  const [savingProfile, setSavingProfile] = useState(false);
  const [savingLogo, setSavingLogo] = useState(false);
  const [savingHours, setSavingHours] = useState(false);
  const [savingAlert, setSavingAlert] = useState(false);

  const [logoFile, setLogoFile] = useState(null);
  // =========================
  // STORE SETTING
  // =========================
  const [setting, setSetting] = useState({
    pharmacy_name: "",
    owner_name: "",
    address: "",
    city: "",
    gps_location: "",
    phone_number: "",
    displayable_email: "",
    logo: "",
  });
  // The store's map pin; saved as an OpenStreetMap link in gps_location.
  const [pin, setPin] = useState(null);

  // =========================
  // BUSINESS HOURS
  // =========================
  const [businessHours, setBusinessHours] = useState([]);

  const normalizeTime = (t) => {
    if (!t || t === "") return null;

    // already valid 24h format
    const match = t.match(/^([01]\d|2[0-3]):([0-5]\d)$/);

    return match ? t : null;
  };

  // =========================
  // FETCH
  // =========================

  const fetchData = async () => {
    try {
      setLoading(true);

      const [settingRes, businessRes] = await Promise.all([
        api.get("/owner/setting/getSetting"),
        api.get("/owner/business-hour/getBusinessHour"),
      ]);

      const saved = settingRes.data.data;
      setSetting(saved);
      setPin(toPoint(saved?.latitude, saved?.longitude) || pointFromLink(saved?.gps_location));

      // normalize
      const normalized = DAYS.map((day) => {
        const found = businessRes.data.find((item) => item.day_of_week === day);

        if (!found) {
          return {
            id: null,
            day_of_week: day,
            open_time: "",
            close_time: "",
            is_open: false,
          };
        }

        return {
          ...found,
          open_time: found.open_time?.slice(0, 5) || "",
          close_time: found.close_time?.slice(0, 5) || "",
        };
      });

      setBusinessHours(normalized);
    } catch (err) {
      toast.error("Failed to load settings");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  // =========================
  // CHANGE SETTING
  // =========================
  const handleSettingChange = (e) => {
    const { name, value } = e.target;
    setSetting({
      ...setting,
      [name]: value,
    });
  };

  // A pin from the map picker; the looked-up address fills the address and city when empty.
  const handlePin = (picked) => {
    if (!picked) return;
    setPin(picked.point);
    setSetting((prev) => ({
      ...prev,
      gps_location: osmLink(picked.point),
      address: prev.address || picked.address?.street || picked.address?.label || "",
      city: prev.city || picked.address?.city || "",
    }));
  };

  const handleLogoChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      setLogoFile(file);
    }
  };

  const saveProfile = async () => {
    const missingFields = [];

    if (!setting.pharmacy_name?.trim()) missingFields.push("Pharmacy Name");
    if (!setting.owner_name?.trim()) missingFields.push("Owner Name");
    if (!setting.address?.trim()) missingFields.push("Address");
    if (!setting.city?.trim()) missingFields.push("City");
    if (!setting.phone_number?.trim()) missingFields.push("Phone Number");

    if (missingFields.length > 0) {
      toast.error(`Missing: ${missingFields.join(", ")}`);
      return;
    }

    const toastId = toast.loading("Saving profile...");
    setSavingProfile(true);

    try {
      const formData = new FormData();

      formData.append("pharmacy_name", setting.pharmacy_name.trim());
      formData.append("owner_name", setting.owner_name.trim());
      formData.append("address", setting.address.trim());
      formData.append("city", setting.city.trim());
      formData.append("phone_number", setting.phone_number.trim());
      formData.append(
        "displayable_email",
        setting.displayable_email?.trim() || "",
      );

      if (setting.gps_location) {
        formData.append("gps_location", setting.gps_location.trim());
      }

      await api.post("/owner/setting/updateSetting", formData);

      toast.success("Profile updated", { id: toastId });
    } catch (err) {
      console.error(err);
      toast.error("Failed to update profile", { id: toastId });
    } finally {
      setSavingProfile(false);
    }
  };
  const uploadLogo = async () => {
    if (!logoFile) {
      toast.error("Please select a logo first");
      return;
    }

    const toastId = toast.loading("Uploading logo...");
    setSavingLogo(true);

    try {
      const formData = new FormData();
      formData.append("logo", logoFile);

      const res = await api.post("/owner/setting/uploadLogo", formData);

      setSetting((prev) => ({
        ...prev,
        logo: res.data.data.logo_url,
      }));

      toast.success("Logo updated", { id: toastId });
    } catch (err) {
      console.error(err);
      toast.error("Failed to upload logo", { id: toastId });
    } finally {
      setSavingLogo(false);
    }
  };

  // Turns one notification email on or off; the in-app notification always shows.
  // field is "notification_enabled" (new orders) or "low_stock_alert" (low stock).
  const toggleEmail = async (field, label) => {
    const on = field === "low_stock_alert" ? setting.low_stock_alert > 0 : setting.notification_enabled !== false;
    const next = field === "low_stock_alert" ? (on ? 0 : 1) : !on;
    setSavingAlert(true);
    try {
      await api.post("/owner/setting/updateSetting", { [field]: next });
      setSetting((prev) => ({ ...prev, [field]: next }));
      toast.success(`${label} emails ${on ? "off" : "on"}`);
    } catch (err) {
      console.error(err);
      toast.error("Failed to update notification setting");
    } finally {
      setSavingAlert(false);
    }
  };

  const saveBusinessHours = async () => {
    const toastId = toast.loading("Saving business hours...");
    setSavingHours(true);

    try {
      const groupOf = (days) => {
        const first = businessHours.find((d) => d.day_of_week === days[0]);
        return {
          days,
          open_time: normalizeTime(first?.open_time),
          close_time: normalizeTime(first?.close_time),
          is_open: first?.is_open,
        };
      };
      const groups = [
        groupOf(["monday", "tuesday", "wednesday", "thursday", "friday"]),
        groupOf(["saturday", "sunday"]),
      ];

      await api.post("/owner/business-hour/bulk", { groups });

      toast.success("Business hours updated", { id: toastId });
    } catch (err) {
      console.log(err.response?.data);
      toast.error("Failed to update business hours", { id: toastId });
    } finally {
      setSavingHours(false);
    }
  };

  // =========================
  // LOADING SKELETON
  // =========================
  if (loading) {
    return (
      <div className="min-h-screen bg-[#f7f7fb] p-6">
        <div className="mx-auto max-w-4xl space-y-6 animate-pulse">
          {[1, 2, 3].map((item) => (
            <div
              key={item}
              className="rounded-3xl border border-gray-200 bg-white p-6"
            >
              <div className="h-5 w-48 bg-gray-200 rounded mb-6" />

              <div className="space-y-4">
                {[1, 2, 3, 4].map((i) => (
                  <div key={i}>
                    <div className="h-4 w-24 bg-gray-200 rounded mb-2" />
                    <div className="h-12 bg-gray-100 rounded-xl" />
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#f7f7fb] p-6">
      <div className="mx-auto max-w-4xl space-y-6">
        <StoreInfoSection
          setting={setting}
          pin={pin}
          onChange={handleSettingChange}
          onPin={handlePin}
          onSaveProfile={saveProfile}
          savingProfile={savingProfile}
          onLogoChange={handleLogoChange}
          onUploadLogo={uploadLogo}
          savingLogo={savingLogo}
        />

        <BusinessHoursSection
          businessHours={businessHours}
          setBusinessHours={setBusinessHours}
          onSave={saveBusinessHours}
          saving={savingHours}
        />

        {/* Notifications */}
        <NotificationSetting
          newOrderEmail={setting.notification_enabled !== false}
          onToggleNewOrder={() => toggleEmail("notification_enabled", "New order")}
          lowStockEmail={setting.low_stock_alert > 0}
          onToggleLowStock={() => toggleEmail("low_stock_alert", "Low stock")}
          saving={savingAlert}
        />
      </div>
    </div>
  );
}
