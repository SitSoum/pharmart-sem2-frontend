import {
  ChevronLeft,
  Store,
  FileText,
  Camera,
} from "lucide-react";

export function ReviewStep({
  onBack,
  onEdit,
  onSubmit,
  formData = {},
  loading = false,
  error = "",
}) {
  const sections = [
    {
      id: "profile",
      title: "Pharmacy profile",
      detail: formData?.profile ? "Saved" : "Not completed",
      icon: Store,
      done: !!formData?.profile,
    },
    {
      id: "documents",
      title: "Documents",
      detail: formData?.documents ? "Uploaded" : "Missing documents",
      icon: FileText,
      done: !!formData?.documents,
    },
    {
      id: "selfie",
      title: "Selfie",
      detail: formData?.selfie ? "Uploaded" : "Missing selfie",
      icon: Camera,
      done: !!formData?.selfie,
    },
  ];

  const canSubmit = sections.every((s) => s.done);

  return (
    <div className="space-y-6">
      {/* HEADER */}
      <div>
        <h3 className="font-bold text-lg text-slate-800">Review and submit</h3>
        <p className="text-sm text-slate-500">
          An admin reviews your application, usually within 1 to 3 business days.
        </p>
      </div>

      {/* SECTIONS */}
      <div className="space-y-3">
        {sections.map((section) => (
          <div
            key={section.id}
            className="flex items-center justify-between p-4 border border-gray-200 rounded-xl"
          >
            <div className="flex items-center gap-4">
              <div
                className={`p-2 rounded-xl ${
                  section.done
                    ? "bg-green-50 text-green-600"
                    : "bg-gray-100 text-slate-400"
                }`}
              >
                <section.icon size={20} />
              </div>

              <div>
                <h4 className="text-sm font-bold text-slate-800">
                  {section.title}
                </h4>
                <p className="text-xs text-slate-500">{section.detail}</p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => onEdit?.(section.id)}
              className="px-3 py-1.5 text-xs font-medium rounded-lg text-[#F06292] hover:bg-pink-50"
            >
              Edit
            </button>
          </div>
        ))}
      </div>

      <p className="text-xs text-slate-500">
        By submitting, you confirm the information is accurate, the documents
        are valid, and you agree to the terms and conditions.
      </p>

      {error && (
        <p role="alert" className="text-sm text-red-600">
          {error}
        </p>
      )}

      <div className="pt-6 border-t border-gray-100 flex items-center gap-3">
        <button
          type="button"
          onClick={onBack}
          disabled={loading}
          className="px-4 py-2.5 rounded-xl text-sm font-medium text-slate-600 hover:bg-gray-50 disabled:opacity-50 flex items-center"
        >
          <ChevronLeft size={16} className="mr-1" />
          Back
        </button>
        <button
          type="button"
          onClick={onSubmit}
          disabled={!canSubmit || loading}
          className="ml-auto px-6 py-2.5 rounded-xl text-sm font-semibold text-white bg-[#F06292] hover:bg-pink-600 disabled:bg-pink-200 disabled:cursor-not-allowed transition"
        >
          {loading ? "Submitting..." : "Submit application"}
        </button>
      </div>
    </div>
  );
}
