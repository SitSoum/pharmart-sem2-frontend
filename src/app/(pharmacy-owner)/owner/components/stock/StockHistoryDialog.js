"use client";

import { useEffect, useState } from "react";
import api from "@/lib/axios";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

const REASON_LABELS = {
  opening: "Opening stock",
  received: "Received",
  returned: "Returned",
  damaged: "Damaged",
  expired: "Expired",
  correction: "Count correction",
  order: "Order accepted",
  order_cancelled: "Order cancelled",
};

// StockHistoryDialog lists every change to one package's stock, newest first, so the owner can
// see where a count came from.
export default function StockHistoryDialog({ row, onClose }) {
  // the history loaded last, and which package it is of
  const [loaded, setLoaded] = useState({ packageId: null, moves: [] });
  const loading = Boolean(row) && loaded.packageId !== row.package_id;
  const moves = loaded.moves;

  useEffect(() => {
    if (!row) return;
    let live = true;
    api
      .get(`/owner/stock/${row.package_id}/history`)
      .then((res) => live && setLoaded({ packageId: row.package_id, moves: res.data.data || [] }))
      .catch(() => live && setLoaded({ packageId: row.package_id, moves: [] }));
    return () => {
      live = false;
    };
  }, [row]);

  return (
    <Dialog open={Boolean(row)} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Stock history</DialogTitle>
          <DialogDescription>
            {row?.product_name} · {row?.package_name} · now {row?.stock_quantity}
          </DialogDescription>
        </DialogHeader>

        <div className="max-h-[60vh] overflow-y-auto -mx-2">
          {loading && <p className="p-4 text-sm text-slate-500">Loading...</p>}
          {!loading && moves.length === 0 && (
            <p className="p-4 text-sm text-slate-500">No changes recorded yet.</p>
          )}
          {!loading &&
            moves.map((m) => (
              <div key={m.id} className="flex items-start justify-between gap-3 px-2 py-3 border-b border-slate-100">
                <div>
                  <div className="text-sm font-medium text-slate-800">
                    {REASON_LABELS[m.reason] || m.reason}
                    {m.order_number && <span className="text-slate-500 font-normal"> · {m.order_number}</span>}
                  </div>
                  {m.note && <div className="text-xs text-slate-500">{m.note}</div>}
                  <div className="text-xs text-slate-400">{new Date(m.created_at).toLocaleString()}</div>
                </div>
                <div className="text-right shrink-0">
                  <div className={`text-sm font-semibold ${m.change > 0 ? "text-green-600" : "text-red-600"}`}>
                    {m.change > 0 ? `+${m.change}` : m.change}
                  </div>
                  <div className="text-xs text-slate-400">left {m.stock_after}</div>
                </div>
              </div>
            ))}
        </div>
      </DialogContent>
    </Dialog>
  );
}
