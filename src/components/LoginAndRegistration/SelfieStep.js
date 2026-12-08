"use client";

import React, { useState, useRef, useEffect } from "react";

import { Camera, CheckCircle2, XCircle } from "lucide-react";

import { StepActions } from "./StepActions";

import api from "@/lib/axios";

import { useSearchParams } from "next/navigation";

import Image from "next/image";

export function SelfieStep({ file, setFile, done, onSaved, onRefresh, onBack }) {
  const searchParams = useSearchParams();

  const ownerId = searchParams.get("owner_id");

  const [preview, setPreview] = useState(null);

  const [existingSelfie, setExistingSelfie] = useState(null);

  const [result, setResult] = useState(null);

  const [loading, setLoading] = useState(false);
  const [fetching, setFetching] = useState(true);
  const [error, setError] = useState("");

  const inputRef = useRef(null);

  // -----------------------
  // LOAD EXISTING SELFIE
  // -----------------------
  useEffect(() => {
    const fetchData = async () => {
      try {
        setFetching(true);

        const selfieRes = await api.get(`/owners/${ownerId}/ekyc/selfie`);

        if (selfieRes.data?.selfie_url) {
          setExistingSelfie(
            `${process.env.NEXT_PUBLIC_STORAGE_URL}/storage/${selfieRes.data.selfie_url}`,
          );
        }

        const resultRes = await api.get(`/owners/${ownerId}/ekyc/face-result`);

        if (resultRes.data?.score !== undefined) {
          setResult(resultRes.data);
        }
      } catch (err) {
        console.log("No selfie yet");
      } finally {
        setFetching(false);
      }
    };

    if (ownerId) {
      fetchData();
    }
  }, [ownerId]);

  // -----------------------
  // PICK FILE
  // -----------------------
  const handleCapture = () => {
    inputRef.current?.click();
  };

  const handleFileChange = (e) => {
    const selected = e.target.files[0];
    e.target.value = "";
    if (!selected) return;
    if (selected.size > 5 * 1024 * 1024) {
      setError("The photo must be 5 MB or smaller.");
      return;
    }
    if (preview) URL.revokeObjectURL(preview);
    setError("");
    setFile(selected);
    setPreview(URL.createObjectURL(selected));
    setResult(null);
  };

  // Undo a new pick: show the saved selfie again, if any.
  const handleRemove = () => {
    if (preview) URL.revokeObjectURL(preview);
    setFile(null);
    setPreview(null);
  };

  // -----------------------
  // SAVE SELFIE + VERIFY
  // -----------------------
  const isNew = file instanceof File;

  const handleSave = async () => {
    // Nothing new and the saved selfie was already checked: just move on.
    if (!isNew && done && result) {
      await onSaved?.();
      return;
    }

    setLoading(true);
    setError("");
    try {
      if (isNew) {
        const formData = new FormData();
        formData.append("selfie", file);
        const up = await api.post(`/owners/${ownerId}/ekyc/selfie`, formData);
        if (up.data?.selfie_url) {
          setExistingSelfie(
            `${process.env.NEXT_PUBLIC_STORAGE_URL}/storage/${up.data.selfie_url}`,
          );
        }
        handleRemove();
      }

      const res = await api.post(`/owners/${ownerId}/ekyc/step3`);
      setResult(res.data.result);

      // A match moves on; a mismatch stays here so the owner can retake the photo.
      if (res.data.result?.passed) {
        await onSaved?.();
      } else {
        await onRefresh?.();
      }
    } catch (err) {
      const errors = err?.response?.data?.errors;
      setError(
        (errors && Object.values(errors)[0]?.[0]) ||
          err?.response?.data?.message ||
          "We could not check your selfie. Please try again.",
      );
    } finally {
      setLoading(false);
    }
  };

  const displayImage = preview || existingSelfie;

  return (
    <div className="space-y-6">
      <input
        type="file"
        accept="image/jpeg,image/png,image/webp"
        capture="user"
        ref={inputRef}
        onChange={handleFileChange}
        className="hidden"
      />

      <div className="flex items-start gap-3">
        <div className="p-2 bg-pink-50 rounded-lg text-[#F06292]">
          <Camera size={20} />
        </div>
        <div>
          <h3 className="font-bold text-lg">Selfie</h3>
          <p className="text-sm text-slate-500">
            We compare it with your ID card photo. Face the camera in good
            light, without glasses or a hat.
          </p>
        </div>
      </div>

      {fetching ? (
        <div className="w-40 h-40 mx-auto rounded-full bg-gray-100 animate-pulse" />
      ) : displayImage ? (
        <div className="space-y-4 text-center">
          <div className="relative w-40 h-40 mx-auto rounded-full overflow-hidden border-4 border-pink-100">
            <Image src={displayImage} alt="Your selfie" fill className="object-cover" unoptimized />
          </div>
          <div className="flex justify-center gap-2">
            <button
              type="button"
              disabled={loading}
              onClick={handleCapture}
              className="px-3 py-1.5 text-xs font-medium rounded-lg border border-gray-200 hover:bg-gray-50 disabled:opacity-50"
            >
              Retake
            </button>
            {preview && (
              <button
                type="button"
                disabled={loading}
                onClick={handleRemove}
                className="px-3 py-1.5 text-xs font-medium rounded-lg text-slate-500 hover:bg-gray-50 disabled:opacity-50"
              >
                Undo
              </button>
            )}
          </div>
        </div>
      ) : (
        <button
          type="button"
          onClick={handleCapture}
          className="w-full border border-dashed border-gray-300 rounded-2xl p-10 text-center hover:border-[#F06292] hover:bg-pink-50/40 transition"
        >
          <Camera size={36} className="mx-auto mb-3 text-gray-300" />
          <span className="block text-sm font-medium text-slate-800">Take or upload a selfie</span>
          <span className="block text-xs text-slate-500 mt-1">JPG, PNG or WebP, up to 5 MB</span>
        </button>
      )}

      {result && !isNew && (
        <div
          className={`flex items-start gap-3 p-4 rounded-xl text-sm ${
            result.passed ? "bg-green-50 text-green-700" : "bg-amber-50 text-amber-800"
          }`}
        >
          {result.passed ? <CheckCircle2 size={18} className="shrink-0" /> : <XCircle size={18} className="shrink-0" />}
          <p>
            {result.passed
              ? "Your selfie matches your ID card."
              : "We couldn't match your selfie to your ID card. Retake it facing the camera in brighter light, or continue and an admin will check it by hand."}
          </p>
        </div>
      )}

      <StepActions
        onBack={onBack}
        onNext={handleSave}
        nextLabel={!isNew && done && result ? "Continue" : "Verify & continue"}
        disabled={!displayImage}
        busy={loading}
        error={error}
      />
    </div>
  );
}
