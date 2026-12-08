"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import Image from "next/image";
import { Upload, CheckCircle2, FileText } from "lucide-react";

import api from "@/lib/axios";
import { StepActions } from "./StepActions";

// The files the API accepts for step 2 (jpg, png, webp or pdf, up to 10 MB).
const ACCEPT = "image/jpeg,image/png,image/webp,application/pdf";
const MAX_BYTES = 10 * 1024 * 1024;

const DOCUMENTS = [
  { key: "license", label: "Pharmacy license", desc: "Your business license" },
  { key: "professional", label: "Pharmacist license", desc: "The pharmacist's professional certificate" },
  { key: "registration", label: "Business registration", desc: "Company registration certificate" },
];

const ID_SIDES = [
  { key: "id_front", label: "Front side" },
  { key: "id_back", label: "Back side" },
];

export default function DocumentUploadFormStep({ files, setFiles, done, onSaved, onBack }) {
  const searchParams = useSearchParams();
  const ownerId = searchParams.get("owner_id");

  const [existing, setExisting] = useState({});
  const [fetching, setFetching] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  // Load the documents already on file.
  useEffect(() => {
    if (!ownerId) return;
    api
      .get(`/owners/${ownerId}/ekyc/getstep2`)
      .then((res) => setExisting(res.data || {}))
      .catch(() => {})
      .finally(() => setFetching(false));
  }, [ownerId]);

  const existingPath = (key) => existing?.[key]?.[0]?.file_url || null;

  const pickFile = (key, file) => {
    if (!file) return;
    if (file.size > MAX_BYTES) {
      setError("Each file must be 10 MB or smaller.");
      return;
    }
    setError("");
    setFiles((prev) => ({ ...prev, [key]: file }));
  };

  // Undo a new pick: the slot falls back to the file already on file, if any.
  const undoFile = (key) => setFiles((prev) => ({ ...prev, [key]: null }));

  const allKeys = [...DOCUMENTS, ...ID_SIDES].map((d) => d.key);
  const newFiles = allKeys.filter((key) => files[key] instanceof File);
  const isValid = allKeys.every((key) => files[key] instanceof File || existingPath(key));

  const handleSave = async () => {
    // Nothing new to upload and the step is already done: just move on.
    if (newFiles.length === 0 && done) {
      await onSaved?.();
      return;
    }

    setSaving(true);
    setError("");
    try {
      const formData = new FormData();
      newFiles.forEach((key) => formData.append(key, files[key]));
      await api.post(`/owners/${ownerId}/ekyc/step2`, formData);

      const res = await api.get(`/owners/${ownerId}/ekyc/getstep2`);
      setExisting(res.data || {});
      setFiles({});
      await onSaved?.();
    } catch (err) {
      const errors = err?.response?.data?.errors;
      setError(
        (errors && Object.values(errors)[0]?.[0]) ||
          err?.response?.data?.message ||
          "Upload failed. Please try again.",
      );
    } finally {
      setSaving(false);
    }
  };

  if (fetching) {
    return (
      <div className="space-y-4 animate-pulse">
        <div className="h-10 w-1/2 bg-gray-100 rounded-lg" />
        <div className="h-20 bg-gray-100 rounded-xl" />
        <div className="h-20 bg-gray-100 rounded-xl" />
        <div className="h-20 bg-gray-100 rounded-xl" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-start gap-3">
        <div className="p-2 bg-pink-50 rounded-lg text-[#F06292]">
          <FileText size={20} />
        </div>
        <div>
          <h3 className="font-bold text-lg">Required documents</h3>
          <p className="text-sm text-slate-500">
            Clear photos or PDFs, up to 10 MB each.
          </p>
        </div>
      </div>

      <div className="space-y-3">
        {DOCUMENTS.map((doc) => (
          <FileSlot
            key={doc.key}
            label={doc.label}
            desc={doc.desc}
            file={files[doc.key]}
            existingPath={existingPath(doc.key)}
            disabled={saving}
            onPick={(file) => pickFile(doc.key, file)}
            onUndo={() => undoFile(doc.key)}
          />
        ))}
      </div>

      <div className="space-y-3">
        <div>
          <h4 className="font-semibold text-sm text-slate-800">National ID card</h4>
          <p className="text-xs text-slate-500">Both sides, with all four corners visible.</p>
        </div>
        <div className="space-y-3">
          {ID_SIDES.map((side) => (
            <FileSlot
              key={side.key}
              label={side.label}
              file={files[side.key]}
              existingPath={existingPath(side.key)}
              disabled={saving}
              onPick={(file) => pickFile(side.key, file)}
              onUndo={() => undoFile(side.key)}
            />
          ))}
        </div>
      </div>

      <StepActions
        onBack={onBack}
        onNext={handleSave}
        nextLabel={newFiles.length === 0 && done ? "Continue" : "Save & continue"}
        disabled={!isValid}
        busy={saving}
        error={error}
      />
    </div>
  );
}

// FileSlot shows one document: an empty drop target, or a preview with Replace and Undo.
function FileSlot({ label, desc, file, existingPath, disabled, onPick, onUndo }) {
  const inputRef = useRef(null);

  // A preview URL for a newly picked file, freed when the file changes.
  const localUrl = useMemo(() => (file instanceof File ? URL.createObjectURL(file) : null), [file]);
  useEffect(() => () => localUrl && URL.revokeObjectURL(localUrl), [localUrl]);

  const isNew = file instanceof File;
  const url = localUrl || (existingPath ? `${process.env.NEXT_PUBLIC_STORAGE_URL}/storage/${existingPath}` : null);
  const isPdf = isNew ? file.type === "application/pdf" : /\.pdf$/i.test(existingPath || "");
  const name = isNew ? file.name : existingPath?.split("/").pop();

  const input = (
    <input
      ref={inputRef}
      type="file"
      accept={ACCEPT}
      hidden
      onChange={(e) => {
        onPick(e.target.files[0]);
        e.target.value = "";
      }}
    />
  );

  if (!url) {
    return (
      <button
        type="button"
        disabled={disabled}
        onClick={() => inputRef.current?.click()}
        className="w-full flex items-center gap-4 p-4 border border-dashed border-gray-300 rounded-xl text-left hover:border-[#F06292] hover:bg-pink-50/40 transition disabled:opacity-50"
      >
        {input}
        <span className="p-2.5 rounded-lg bg-gray-50 text-slate-400">
          <Upload size={18} />
        </span>
        <span className="flex-1 min-w-0">
          <span className="block text-sm font-medium text-slate-800">{label}</span>
          {desc && <span className="block text-xs text-slate-500">{desc}</span>}
        </span>
        <span className="text-sm font-medium text-[#F06292]">Upload</span>
      </button>
    );
  }

  return (
    <div className="flex items-center gap-3 sm:gap-4 p-3 border border-gray-200 rounded-xl">
      {input}
      <a
        href={url}
        target="_blank"
        rel="noreferrer"
        className="relative w-14 h-14 sm:w-16 sm:h-16 shrink-0 rounded-lg overflow-hidden bg-gray-50 border border-gray-100 flex items-center justify-center"
      >
        {isPdf ? (
          <FileText className="text-slate-400" size={24} />
        ) : (
          <Image src={url} alt={label} fill className="object-cover" unoptimized />
        )}
      </a>
      <div className="flex-1 min-w-0">
        <div className="flex items-start gap-1.5">
          {isNew ? (
            <span className="w-2 h-2 rounded-full bg-[#F06292] shrink-0" />
          ) : (
            <CheckCircle2 size={14} className="text-green-600 shrink-0" />
          )}
          <span className="text-sm font-medium text-slate-800 leading-tight">{label}</span>
        </div>
        <p className="text-xs text-slate-500 truncate">
          {isNew ? `${name} · not saved yet` : "On file"}
        </p>
      </div>
      <div className="flex gap-1 shrink-0">
        <button
          type="button"
          disabled={disabled}
          onClick={() => inputRef.current?.click()}
          className="px-3 py-1.5 text-xs font-medium rounded-lg border border-gray-200 hover:bg-gray-50 disabled:opacity-50"
        >
          Replace
        </button>
        {isNew && (
          <button
            type="button"
            disabled={disabled}
            onClick={onUndo}
            className="px-3 py-1.5 text-xs font-medium rounded-lg text-slate-500 hover:bg-gray-50 disabled:opacity-50"
          >
            Undo
          </button>
        )}
      </div>
    </div>
  );
}
