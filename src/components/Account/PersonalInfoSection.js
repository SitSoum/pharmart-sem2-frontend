"use client";

import { User } from "lucide-react";
import api from "@/lib/axios";
import React, { useEffect, useState, useRef } from "react";
import { useRouter } from "next/navigation";
import Swal from "sweetalert2";
import { useAuth } from "@/context/AuthContext";

const SkeletonInput = () => (
  <div className="w-full h-10.5 rounded-xl bg-gray-100 animate-pulse"></div>
);

const PersonalInfoSection = () => {
  const router = useRouter();
  const { refreshAuth } = useAuth();
  const [form, setForm] = useState({
    customer_name: "",
    phone_number: "",
    email: "",
  });

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  // cache
  const cacheRef = useRef(null);

  useEffect(() => {
    const fetchData = async () => {
      try {
        // ✅ real cache
        if (cacheRef.current) {
          setForm(cacheRef.current);
          setLoading(false);
          return;
        }

        const res = await api.get(
          "/customer/information/getCustomerInformation",
        );

        if (res.data?.data) {
          setForm(res.data.data);

          // store in cache
          cacheRef.current = res.data.data;
        }
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (saving) return;
    setSaving(true);

    try {
      const res = await api.put(
        "/customer/information/updateCustomerInformation",
        form,
      );

      const updated = res.data.data;

      setForm(updated);

      // ✅ update cache too
      cacheRef.current = updated;

      // The header shows the account's name, and the first save completes onboarding.
      refreshAuth();

      Swal.fire({
        icon: "success",
        title: "Saved!",
        text: "Your personal information has been updated.",
        confirmButtonColor: "#F06292",
      });
    } catch (err) {
      console.error(err);
      // Show the API's reason (an invalid email, a name too long) when it gives one.
      const errors = err.response?.data?.errors;
      const first = errors && Object.values(errors)[0];
      Swal.fire({
        icon: "error",
        title: "Not saved",
        text:
          (Array.isArray(first) ? first[0] : first) ||
          err.response?.data?.message ||
          "Failed to update information. Please try again.",
        confirmButtonColor: "#F06292",
      });
    } finally {
      setSaving(false);
    }
  };
  return (
    <section className="bg-white rounded-2xl shadow-sm border border-gray-100 p-8">
      <div className="flex items-center gap-2 mb-6 text-[#F06292]">
        <User size={20} />
        <h2 className="text-xl font-semibold text-slate-800">
          Personal Information
        </h2>
      </div>

      <form className="space-y-6" onSubmit={handleSubmit}>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="space-y-2">
            <label className="text-sm font-medium text-slate-600">
              Full Name
            </label>
            {loading ? (
              <SkeletonInput />
            ) : (
              <input
                type="text"
                name="customer_name"
                value={form.customer_name || ""}
                required
                maxLength={255}
                onChange={handleChange}
                className="w-full px-4 py-2.5 rounded-xl border border-gray-200 focus:ring-2 focus:ring-[#F06292] focus:outline-none transition-all"
              />
            )}
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium text-slate-600">
              Phone Number
            </label>
            {loading ? (
              <SkeletonInput />
            ) : (
              <input
                type="tel"
                name="phone_number"
                value={form.phone_number || ""}
                maxLength={50}
                onChange={handleChange}
                className="w-full px-4 py-2.5 rounded-xl border border-gray-200 focus:ring-2 focus:ring-[#F06292] focus:outline-none transition-all"
              />
            )}
          </div>
        </div>

        <div className="space-y-2">
          <label className="text-sm font-medium text-slate-600">
            Email Address
          </label>
          {loading ? (
            <SkeletonInput />
          ) : (
            <input
              type="email"
              name="email"
              value={form.email || ""}
              onChange={handleChange}
              className="w-full px-4 py-2.5 rounded-xl border border-gray-200 focus:ring-2 focus:ring-pink-500 focus:outline-none transition-all"
            />
          )}
        </div>

        <button
          disabled={saving || loading}
          className="bg-[#F06292] hover:bg-pink-600 text-white font-medium px-8 py-2.5 rounded-full transition-colors shadow-md shadow-pink-200 disabled:opacity-60"
        >
          {saving ? "Saving..." : "Save Changes"}
        </button>
      </form>
    </section>
  );
};

export default PersonalInfoSection;
