"use client";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { Package, AlertTriangle, Plus, ArrowUpDown, X } from "lucide-react";
import { toast } from "sonner";

const CATEGORIES = ["All", "Linen", "Toiletries", "Minibar", "Cleaning", "Stationery", "Other"];

export default function InventoryPage() {
  const [items, setItems] = useState<any[]>([]);
  const [lowStockCount, setLowStockCount] = useState(0);
  const [category, setCategory] = useState("All");
  const [lowStockOnly, setLowStockOnly] = useState(false);
  const [loading, setLoading] = useState(true);

  const [adjustItem, setAdjustItem] = useState<any>(null);
  const [delta, setDelta] = useState(0);
  const [notes, setNotes] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (category !== "All") params.set("category", category);
      if (lowStockOnly) params.set("low_stock", "true");
      const res = await fetch(`/api/inventory?${params.toString()}`, { cache: "no-store" });
      if (res.ok) {
        const d = await res.json();
        setItems(d.items ?? []);
        setLowStockCount(d.lowStockCount ?? 0);
      }
    } finally {
      setLoading(false);
    }
  }, [category, lowStockOnly]);

  useEffect(() => {
    load();
  }, [load]);

  const handleAdjust = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!adjustItem || delta === 0) return;
    const res = await fetch("/api/inventory", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        id: adjustItem.id,
        delta,
        type: delta > 0 ? "PURCHASE_IN" : "HOUSEKEEPING_OUT",
        notes: notes || (delta > 0 ? "Stock restock" : "Housekeeping issue"),
      }),
    });
    if (!res.ok) {
      toast.error("Failed to update stock");
      return;
    }
    toast.success(`Updated stock for ${adjustItem.name}`);
    setAdjustItem(null);
    load();
  };

  return (
    <div className="space-y-5 animate-fade-in">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-serif text-2xl text-navy-700">Inventory</h1>
          <p className="text-muted-foreground text-sm">
            Consumables, linen, toiletries and minibar stock
          </p>
        </div>
        <div className="flex gap-2">
          <Link
            href="/inventory/purchase"
            className="border border-navy-300 text-navy-700 text-sm px-4 py-2 rounded-lg hover:bg-navy-50 transition-colors"
          >
            Record Purchase
          </Link>
          <Link
            href="/inventory/new"
            className="bg-navy-700 text-white text-sm px-4 py-2 rounded-lg hover:bg-navy-800 transition-colors flex items-center gap-1"
          >
            <Plus size={14} /> Add Item
          </Link>
        </div>
      </div>

      {/* Alert strip */}
      <div className="bg-amber-50 border border-amber-300 rounded-xl px-4 py-3 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <AlertTriangle size={16} className="text-amber-600 shrink-0" />
          <span className="text-sm text-amber-800">
            <strong>{lowStockCount} item{lowStockCount !== 1 ? "s" : ""}</strong> are at or below reorder level.
          </span>
        </div>
        <button
          type="button"
          onClick={() => setLowStockOnly((v) => !v)}
          className={`text-xs px-3 py-1 rounded-full border font-medium ${
            lowStockOnly ? "bg-amber-600 text-white border-amber-600" : "bg-white text-amber-800 border-amber-400"
          }`}
        >
          {lowStockOnly ? "Showing Low Stock Only" : "Filter Low Stock"}
        </button>
      </div>

      {/* Category filter */}
      <div className="flex gap-2 flex-wrap">
        {CATEGORIES.map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setCategory(cat)}
            className={`px-3 py-1 text-sm border rounded-full transition-colors ${
              category === cat
                ? "bg-navy-700 text-white border-navy-700"
                : "bg-white hover:bg-navy-50 hover:border-navy-400"
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Table */}
      <div className="bg-white rounded-2xl border shadow-sm overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-navy-700 text-gold-100">
            <tr>
              {["Item", "Category", "Unit", "Total In", "Total Out", "Current Stock", "Reorder Level", "Unit Cost", "Status", "Actions"].map((h) => (
                <th key={h} className="px-4 py-3 text-left text-xs uppercase font-medium tracking-wide">
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={10} className="px-4 py-10 text-center text-muted-foreground">Loading inventory…</td>
              </tr>
            ) : items.length === 0 ? (
              <tr>
                <td colSpan={10} className="px-4 py-10 text-center text-muted-foreground">No items match this filter.</td>
              </tr>
            ) : (
              items.map((item) => (
                <tr key={item.id} className="border-b hover:bg-gray-50">
                  <td className="px-4 py-3 font-medium">
                    <span className="flex items-center gap-2">
                      <Package size={14} className="text-muted-foreground" />
                      {item.name}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-muted-foreground">{item.category}</td>
                  <td className="px-4 py-3 text-muted-foreground">{item.unit}</td>
                  <td className="px-4 py-3 text-emerald-600">+{item.inQty}</td>
                  <td className="px-4 py-3 text-red-500">-{item.outQty}</td>
                  <td className="px-4 py-3 font-semibold">{item.currentStock}</td>
                  <td className="px-4 py-3">{item.reorderLevel}</td>
                  <td className="px-4 py-3">₹{item.costPerUnit}</td>
                  <td className="px-4 py-3">
                    {item.isLowStock ? (
                      <span className="badge-maintenance px-2 py-0.5 rounded-full text-xs">Low Stock</span>
                    ) : (
                      <span className="badge-available px-2 py-0.5 rounded-full text-xs">OK</span>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    <button
                      type="button"
                      onClick={() => {
                        setAdjustItem(item);
                        setDelta(-1);
                        setNotes("");
                      }}
                      className="text-xs text-navy-600 hover:underline flex items-center gap-1 font-medium"
                    >
                      <ArrowUpDown size={12} /> Adjust
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {adjustItem && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <form onSubmit={handleAdjust} className="bg-white rounded-2xl shadow-xl max-w-sm w-full p-6 space-y-4">
            <div className="flex items-center justify-between border-b pb-3">
              <h3 className="font-serif text-lg text-navy-700 font-bold">
                Adjust Stock · {adjustItem.name}
              </h3>
              <button type="button" onClick={() => setAdjustItem(null)} className="p-1 hover:bg-gray-100 rounded-lg">
                <X size={18} />
              </button>
            </div>
            <p className="text-xs text-muted-foreground">
              Current Stock: <strong>{adjustItem.currentStock} {adjustItem.unit}</strong> (use negative numbers to issue stock, positive to restock)
            </p>
            <div>
              <label className="block text-xs font-medium text-muted-foreground mb-1">Quantity Change (+/-)</label>
              <input
                type="number"
                required
                value={delta}
                onChange={(e) => setDelta(Number(e.target.value))}
                className="w-full border rounded-lg px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-muted-foreground mb-1">Reason / Room Ref</label>
              <input
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="e.g. Issued to Floor 2 housekeeping"
                className="w-full border rounded-lg px-3 py-2 text-sm"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setAdjustItem(null)} className="px-4 py-2 border rounded-lg text-sm">
                Cancel
              </button>
              <button type="submit" className="px-5 py-2 bg-navy-700 text-white rounded-lg text-sm font-medium">
                Apply
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
