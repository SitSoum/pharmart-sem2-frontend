"use client";

import React, { useEffect, useState } from "react";
import { Check } from "lucide-react";
import api from "@/lib/axios";
import { setToken } from "@/lib/auth";

import { PharmacyProfileStep } from "./PharmacyProfileStep";
import DocumentUploadFormStep from "./DocumentUploadFormStep";
import { SelfieStep } from "./SelfieStep";
import { PharmacyRegistrationSuccessStep } from "./PhamarcyRegistrationSuccess";
import { ReviewStep } from "./ReviewStep";

const steps = [
  { id: "profile", label: "Profile" },
  { id: "documents", label: "Documents" },
  { id: "selfie", label: "Selfie" },
  { id: "review", label: "Review" },
];

// firstOpenStep picks the step to show: the first one not finished yet.
function firstOpenStep(progress) {
  if (!progress?.profile_completed) return "profile";
  if (!progress?.documents_completed) return "documents";
  if (!progress?.selfie_completed) return "selfie";
  return "review";
}

// EkycFlow is the four eKYC steps (profile, documents, selfie, review) and the success screen.
// Used by onboarding right after sign-up and by the dashboard while the owner is not approved.
// banner: optional content above the steps (the dashboard's review status).
// showDashboardLink: show "Go to Dashboard" on the success screen (off when already there).
export function EkycFlow({ ownerId, banner = null, showDashboardLink = true }) {

  const [progress, setProgress] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState("profile");
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");

  const [profileForm, setProfileForm] = useState({
    owner_name: "",
    pharmacy_name: "",
    date_of_birth: "",
    full_address: "",
    city: "",
    phone_number: "",
    email: "",
  });
  const [documentsForm, setDocumentsForm] = useState({});
  const [selfieFile, setSelfieFile] = useState(null);

  // Load progress once and open the first unfinished step.
  useEffect(() => {
    if (!ownerId) return;
    api
      .get(`/owners/${ownerId}/ekyc/progress`)
      .then((res) => {
        setProgress(res.data);
        setActiveTab(firstOpenStep(res.data));
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [ownerId]);

  const currentIndex = steps.findIndex((s) => s.id === activeTab);

  const isDone = (id) => {
    if (id === "profile") return !!progress?.profile_completed;
    if (id === "documents") return !!progress?.documents_completed;
    if (id === "selfie") return !!progress?.selfie_completed;
    return false;
  };

  // A step opens once the step before it is done.
  const isTabEnabled = (id) => {
    const index = steps.findIndex((s) => s.id === id);
    return index === 0 || isDone(steps[index - 1].id);
  };

  const refreshProgress = async () => {
    const res = await api.get(`/owners/${ownerId}/ekyc/progress`);
    setProgress(res.data);
  };

  // After a step saves: refresh progress, then move to the next step.
  const handleSaved = async () => {
    await refreshProgress();
    const next = steps[currentIndex + 1];
    if (next) setActiveTab(next.id);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const goBack = () => {
    if (currentIndex > 0) setActiveTab(steps[currentIndex - 1].id);
  };

  const handleSubmit = async () => {
    setSubmitting(true);
    setSubmitError("");
    try {
      const res = await api.post(`/owners/${ownerId}/ekyc/step4`);
      setToken(res.data.token);
      setProgress((p) => ({ ...p, submitted: true }));
      window.scrollTo({ top: 0 });
    } catch (err) {
      const message = err?.response?.data?.message || "";
      setSubmitError(
        message.includes("face_verification")
          ? "Your selfie has not been checked yet. Open the Selfie step and choose Verify & continue."
          : message || "Could not submit. Please try again.",
      );
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="w-full max-w-2xl mx-auto px-4 py-8 space-y-6 animate-pulse">
        <div className="h-10 bg-gray-100 rounded-xl" />
        <div className="h-96 bg-gray-100 rounded-2xl" />
      </div>
    );
  }

  if (progress?.submitted) {
    return <PharmacyRegistrationSuccessStep showDashboardLink={showDashboardLink} />;
  }

  const renderStep = () => {
    switch (activeTab) {
      case "profile":
        return (
          <PharmacyProfileStep
            ownerId={ownerId}
            form={profileForm}
            setForm={setProfileForm}
            onSaved={handleSaved}
          />
        );
      case "documents":
        return (
          <DocumentUploadFormStep
            ownerId={ownerId}
            files={documentsForm}
            setFiles={setDocumentsForm}
            done={isDone("documents")}
            onSaved={handleSaved}
            onBack={goBack}
          />
        );
      case "selfie":
        return (
          <SelfieStep
            ownerId={ownerId}
            file={selfieFile}
            setFile={setSelfieFile}
            done={isDone("selfie")}
            onSaved={handleSaved}
            onRefresh={refreshProgress}
            onBack={goBack}
          />
        );
      case "review":
        return (
          <ReviewStep
            onBack={goBack}
            onEdit={setActiveTab}
            onSubmit={handleSubmit}
            loading={submitting}
            error={submitError}
            formData={{
              profile: progress?.profile_completed,
              documents: progress?.documents_completed,
              selfie: progress?.selfie_completed,
            }}
          />
        );
      default:
        return null;
    }
  };

  return (
    <div className="w-full max-w-2xl mx-auto px-4 py-6 sm:py-10">
      {banner}

      <div className="mb-6">
        <h1 className="text-2xl font-bold text-slate-800">
          Verify your pharmacy
        </h1>
        <p className="text-sm text-slate-500 mt-1">
          Four short steps. Your progress is saved after each one.
        </p>
      </div>

      {/* Stepper */}
      <ol className="flex items-center mb-6">
        {steps.map((step, index) => {
          const enabled = isTabEnabled(step.id);
          const active = step.id === activeTab;
          const done = isDone(step.id) && !active;

          return (
            <li
              key={step.id}
              className={`flex items-center ${index < steps.length - 1 ? "flex-1" : ""}`}
            >
              <button
                type="button"
                disabled={!enabled}
                onClick={() => setActiveTab(step.id)}
                aria-label={`Step ${index + 1}: ${step.label}`}
                aria-current={active ? "step" : undefined}
                className="flex items-center gap-2 disabled:cursor-not-allowed"
              >
                <span
                  className={`w-8 h-8 shrink-0 rounded-full flex items-center justify-center text-sm font-semibold transition ${
                    active
                      ? "bg-[#F06292] text-white"
                      : done
                        ? "bg-pink-100 text-[#F06292]"
                        : "bg-gray-100 text-gray-400"
                  }`}
                >
                  {done ? <Check size={16} /> : index + 1}
                </span>
                <span
                  className={`hidden sm:inline text-sm font-medium ${
                    active
                      ? "text-slate-800"
                      : enabled
                        ? "text-slate-600"
                        : "text-slate-400"
                  }`}
                >
                  {step.label}
                </span>
              </button>
              {index < steps.length - 1 && (
                <span
                  className={`flex-1 h-px mx-3 ${isDone(step.id) ? "bg-pink-200" : "bg-gray-200"}`}
                />
              )}
            </li>
          );
        })}
      </ol>
      <p className="sm:hidden -mt-3 mb-4 text-xs font-medium text-slate-500">
        Step {currentIndex + 1} of {steps.length} · {steps[currentIndex].label}
      </p>

      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5 sm:p-8">
        {renderStep()}
      </div>
    </div>
  );
}
