import { ChevronLeft } from "lucide-react";

// The bottom row of every eKYC step: Back on the left, one primary action on the right.
export function StepActions({ onBack, onNext, nextLabel, disabled, busy, error }) {
  return (
    <div className="pt-6 mt-2 border-t border-gray-100 space-y-3">
      {error && (
        <p role="alert" className="text-sm text-red-600">
          {error}
        </p>
      )}
      <div className="flex items-center gap-3">
        {onBack && (
          <button
            type="button"
            onClick={onBack}
            disabled={busy}
            className="px-4 py-2.5 rounded-xl text-sm font-medium text-slate-600 hover:bg-gray-50 disabled:opacity-50 flex items-center"
          >
            <ChevronLeft size={16} className="mr-1" />
            Back
          </button>
        )}
        <button
          type="button"
          onClick={onNext}
          disabled={disabled || busy}
          className="ml-auto px-6 py-2.5 rounded-xl text-sm font-semibold text-white bg-[#F06292] hover:bg-pink-600 disabled:bg-pink-200 disabled:cursor-not-allowed transition"
        >
          {busy ? "Saving..." : nextLabel}
        </button>
      </div>
    </div>
  );
}
