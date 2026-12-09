"use client";

import { useEffect, useState } from "react";
import api from "@/lib/axios";
import { History, PackagePlus, Search } from "lucide-react";
import StockChangeDialog from "../../components/stock/StockChangeDialog";
import StockHistoryDialog from "../../components/stock/StockHistoryDialog";

const FILTERS = ["All", "Low", "Out of stock"];

// The level of a package's stock against its own low-stock alert.
const levelOf = (row) =>
  row.stock_quantity <= 0 ? "out" : row.stock_quantity <= row.low_stock_threshold ? "low" : "ok";

const levelBadge = {
  out: "bg-red-100 text-red-700",
  low: "bg-amber-100 text-amber-700",
  ok: "bg-green-100 text-green-700",
};

// The stock page: every package of the products on sale, its count, and the changes to it.
// Stock is changed here only (deliveries, damage, counts); the product form no longer writes it.
export default function StockPage() {
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState("All");
  const [query, setQuery] = useState("");
  const [changing, setChanging] = useState(null);
  const [viewing, setViewing] = useState(null);

  useEffect(() => {
    api
      .get("/owner/stock")
      .then((res) => setRows(res.data.data || []))
      .catch(() => setRows([]))
      .finally(() => setLoading(false));
  }, []);

  const saved = (packageId, count) => {
    setRows((list) => list.map((r) => (r.package_id === packageId ? { ...r, stock_quantity: count } : r)));
    setChanging(null);
  };

  const q = query.trim().toLowerCase();
  const shown = rows.filter((r) => {
    const level = levelOf(r);
    if (filter === "Low" && level !== "low") return false;
    if (filter === "Out of stock" && level !== "out") return false;
    return !q || `${r.product_name} ${r.package_name}`.toLowerCase().includes(q);
  });

  return (
    <div className="min-h-screen bg-[#f7f7fb] p-6">
      <div className="mb-6">
        <h1 className="text-3xl font-bold text-gray-800">Stock</h1>
        <p className="text-sm text-gray-500 mt-1">
          Record deliveries, damage and counts here. Accepted orders take stock automatically.
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-3 mb-6">
        {FILTERS.map((f) => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={`px-4 py-2 rounded-full text-sm font-medium border transition ${
              filter === f ? "bg-pink-500 text-white border-pink-500" : "bg-white text-gray-600 border-gray-200"
            }`}
          >
            {f}
          </button>
        ))}
        <div className="relative ml-auto w-full sm:w-72">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search products"
            className="w-full h-10 pl-9 pr-3 rounded-full border border-gray-200 bg-white text-sm focus:outline-none focus:border-pink-400"
          />
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
        {loading && <p className="p-6 text-gray-500">Loading stock...</p>}
        {!loading && shown.length === 0 && <p className="p-6 text-gray-500">No packages to show.</p>}
        {!loading &&
          shown.map((r) => {
            const level = levelOf(r);
            return (
              <div key={r.package_id} className="flex flex-wrap items-center gap-4 px-5 py-4 border-b border-gray-100 last:border-0">
                <div className="grow min-w-48">
                  <div className="font-semibold text-gray-800">{r.product_name}</div>
                  <div className="text-sm text-gray-500">
                    {r.package_name}
                    {r.expiry_date && (
                      <> · expires {new Date(r.expiry_date).toLocaleDateString("en-GB", { timeZone: "Asia/Phnom_Penh" })}</>
                    )}
                  </div>
                </div>

                <div className="text-right w-28">
                  <div className="text-2xl font-bold text-gray-800">{r.stock_quantity}</div>
                  <span className={`text-xs px-2 py-0.5 rounded-full ${levelBadge[level]}`}>
                    {level === "out" ? "Out of stock" : level === "low" ? `Low (alert at ${r.low_stock_threshold})` : "In stock"}
                  </span>
                </div>

                <div className="flex gap-2">
                  <button
                    onClick={() => setChanging(r)}
                    className="flex items-center gap-1.5 px-4 h-10 rounded-xl bg-pink-500 text-white text-sm font-medium hover:bg-pink-600"
                  >
                    <PackagePlus size={16} /> Change
                  </button>
                  <button
                    onClick={() => setViewing(r)}
                    className="flex items-center gap-1.5 px-4 h-10 rounded-xl border border-gray-200 text-sm font-medium text-gray-700 hover:bg-gray-50"
                  >
                    <History size={16} /> History
                  </button>
                </div>
              </div>
            );
          })}
      </div>

      <StockChangeDialog key={changing?.package_id ?? "none"} row={changing} onClose={() => setChanging(null)} onSaved={saved} />
      <StockHistoryDialog row={viewing} onClose={() => setViewing(null)} />
    </div>
  );
}
