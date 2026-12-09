"use client";

import { useState } from "react";
import toast from "react-hot-toast";
import api from "@/lib/axios";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

// Each reason says which way the stock moves; a count correction can go either way.
const REASONS = [
  { value: "received", label: "Received", hint: "A delivery came in", sign: 1 },
  { value: "returned", label: "Returned", hint: "A customer brought it back", sign: 1 },
  { value: "damaged", label: "Damaged", hint: "Broken or spoiled", sign: -1 },
  { value: "expired", label: "Expired", hint: "Taken off the shelf", sign: -1 },
  { value: "correction", label: "Count correction", hint: "The shelf count differs", sign: 0 },
];

// StockChangeDialog records one change to a package's stock: what happened and how many.
// The owner never types a new total; the change is added to the live count on the server.
// The page gives it a key per package, so each opening starts with an empty form.
export default function StockChangeDialog({ row, onClose, onSaved }) {
  const [reason, setReason] = useState("received");
  const [direction, setDirection] = useState(1);
  const [amount, setAmount] = useState("");
  const [note, setNote] = useState("");
  const [saving, setSaving] = useState(false);

  const picked = REASONS.find((r) => r.value === reason);
  const sign = picked.sign || direction;
  const qty = parseInt(amount, 10) || 0;
  const after = (row?.stock_quantity ?? 0) + sign * qty;

  const save = async () => {
    if (qty <= 0) {
      toast.error("Enter how many.");
      return;
    }
    if (after < 0) {
      toast.error("Stock cannot go below zero.");
      return;
    }
    setSaving(true);
    try {
      const res = await api.post(`/owner/stock/${row.package_id}`, {
        change: sign * qty,
        reason,
        note: note.trim() || undefined,
      });
      toast.success("Stock updated");
      onSaved(row.package_id, res.data.data.stock_quantity);
    } catch (err) {
      toast.error(err.response?.data?.message || "Could not update stock.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={Boolean(row)} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Change stock</DialogTitle>
          <DialogDescription>
            {row?.product_name} · {row?.package_name}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-2">
            {REASONS.map((r) => (
              <button
                key={r.value}
                type="button"
                onClick={() => setReason(r.value)}
                className={`text-left p-3 rounded-xl border transition ${
                  reason === r.value ? "border-pink-500 bg-pink-50" : "border-slate-200 hover:bg-slate-50"
                } ${r.value === "correction" ? "col-span-2" : ""}`}
              >
                <div className="text-sm font-semibold text-slate-800">
                  {r.label} {r.sign > 0 ? "(+)" : r.sign < 0 ? "(−)" : "(+/−)"}
                </div>
                <div className="text-xs text-slate-500">{r.hint}</div>
              </button>
            ))}
          </div>

          {picked.sign === 0 && (
            <div className="flex gap-2">
              {[
                [1, "Add"],
                [-1, "Remove"],
              ].map(([d, label]) => (
                <button
                  key={label}
                  type="button"
                  onClick={() => setDirection(d)}
                  className={`flex-1 py-2 rounded-xl border text-sm font-medium ${
                    direction === d ? "border-pink-500 bg-pink-50 text-pink-600" : "border-slate-200 text-slate-600"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          )}

          <label className="block">
            <span className="text-sm font-medium text-slate-700">How many</span>
            <input
              type="number"
              min="1"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              className="mt-1 w-full h-11 px-3 rounded-xl border border-slate-200 focus:outline-none focus:border-pink-400"
            />
          </label>

          <label className="block">
            <span className="text-sm font-medium text-slate-700">Note (optional)</span>
            <input
              type="text"
              maxLength={255}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="e.g. invoice number, supplier"
              className="mt-1 w-full h-11 px-3 rounded-xl border border-slate-200 focus:outline-none focus:border-pink-400"
            />
          </label>

          <div className="flex items-center justify-between rounded-xl bg-slate-50 px-4 py-3 text-sm">
            <span className="text-slate-500">Stock</span>
            <span className="font-semibold text-slate-800">
              {row?.stock_quantity ?? 0} → <span className={after < 0 ? "text-red-600" : ""}>{after}</span>
            </span>
          </div>

          <button
            type="button"
            onClick={save}
            disabled={saving}
            className="w-full h-11 rounded-xl bg-pink-500 text-white font-semibold hover:bg-pink-600 disabled:opacity-60"
          >
            {saving ? "Saving..." : "Save change"}
          </button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
