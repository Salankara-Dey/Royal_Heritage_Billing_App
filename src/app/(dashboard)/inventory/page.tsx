"use client";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { Package, AlertTriangle, Plus, ArrowUpDown, X } from "lucide-react";
import { toast } from "sonner";
import { DataTable, DataColumn } from "@/components/ui/DataTable";
import { StatusBadge } from "@/components/ui/StatusBadge";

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

  const columns: DataColumn<any>[] = [
    {
      key: "name",
      header: "Item",
      render: (it) => (
        <span className="font-semibold text-slate-900 flex items-center gap-2">
          <Package size={14} className="text-slate-400" />
          {it.name}
        </span>
      ),
    },
    { key: "cat", header: "Category", render: (it) => <span className="text-xs text-slate-600">{it.category}</span> },
    { key: "unit", header: "Unit", render: (it) => <span className="text-xs text-slate-500">{it.unit}</span> },
    {
      key: "in",
      header: "Total In",
      align: "right",
      render: (it) => <span className="text-emerald-700 font-medium">+{it.inQty}</span>,
    },
    {
      key: "out",
      header: "Total Out",
      align: "right",
      render: (it) => <span className="text-rose-600 font-medium">-{it.outQty}</span>,
    },
    {
      key: "stock",
      header: "Current Stock",
      align: "right",
      render: (it) => <span className="font-bold text-slate-900">{it.currentStock}</span>,
    },
    {
      key: "reorder",
      header: "Reorder At",
      align: "right",
      render: (it) => <span className="text-slate-600">{it.reorderLevel}</span>,
    },
    {
      key: "cost",
      header: "Unit Cost (₹)",
      align: "right",
      render: (it) => `₹${it.costPerUnit}`,
    },
    {
      key: "status",
      header: "Status",
      render: (it) =>
        it.isLowStock ? (
          <StatusBadge status="MAINTENANCE" label="Low Stock" dot />
        ) : (
          <StatusBadge status="CLEAN" label="In Stock" dot />
        ),
    },
    {
      key: "actions",
      header: "Actions",
      align: "right",
      render: (it) => (
        <button
          type="button"
          onClick={() => {
            setAdjustItem(it);
            setDelta(-1);
            setNotes("");
          }}
          className="text-xs font-semibold text-navy-700 hover:underline inline-flex items-center gap-1"
        >
          <ArrowUpDown size={12} /> Adjust
        </button>
      ),
    },
  ];

  return (
    <div className="space-y-5 animate-fade-in">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-serif text-2xl font-bold text-slate-900">Inventory &amp; Supplies</h1>
          <p className="text-slate-500 text-sm">
            Consumables, linen, toiletries and minibar stock tracking
          </p>
        </div>
        <div className="flex gap-2">
          <Link href="/inventory/purchase" className="btn-secondary text-xs">
            Record Purchase
          </Link>
          <Link href="/inventory/new" className="btn-primary text-xs">
            <Plus size={14} /> Add Item
          </Link>
        </div>
      </div>

      {/* Alert strip */}
      <div className="bg-amber-50 border border-amber-200 rounded-xl px-4 py-3 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <AlertTriangle size={16} className="text-amber-600 shrink-0" />
          <span className="text-xs sm:text-sm text-amber-900">
            <strong className="tabular-nums">{lowStockCount} item{lowStockCount !== 1 ? "s" : ""}</strong> at or below reorder level.
          </span>
        </div>
        <button
          type="button"
          onClick={() => setLowStockOnly((v) => !v)}
          className={`text-xs px-3 py-1 rounded-full border font-medium ${
            lowStockOnly ? "bg-amber-600 text-white border-amber-600" : "bg-white text-amber-800 border-amber-300"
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
            className={`px-3 py-1 text-xs font-medium border rounded-full transition-colors ${
              category === cat
                ? "bg-navy-700 text-white border-navy-700"
                : "bg-white text-slate-600 border-slate-200 hover:bg-slate-50"
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      <DataTable
        columns={columns}
        data={items}
        rowKey={(it) => it.id}
        loading={loading}
        emptyTitle="No inventory items found"
        emptyDescription="Add consumables, toiletries, or linen items to track stock levels."
        emptyActionLabel="+ Add Item"
        emptyActionHref="/inventory/new"
      />

      {adjustItem && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <form onSubmit={handleAdjust} className="bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-sm w-full p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="font-serif text-lg text-slate-900 font-bold">
                Adjust Stock · {adjustItem.name}
              </h3>
              <button type="button" onClick={() => setAdjustItem(null)} className="p-1 hover:bg-slate-100 rounded-lg">
                <X size={18} />
              </button>
            </div>
            <p className="text-xs text-slate-500 tabular-nums">
              Current Stock: <strong>{adjustItem.currentStock} {adjustItem.unit}</strong> (negative to issue, positive to restock)
            </p>
            <div>
              <label className="form-label">Quantity Change (+/-)</label>
              <input
                type="number"
                required
                value={delta}
                onChange={(e) => setDelta(Number(e.target.value))}
                className="form-input tabular-nums"
              />
            </div>
            <div>
              <label className="form-label">Reason / Room Ref</label>
              <input
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="e.g. Issued to Floor 2 housekeeping"
                className="form-input"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setAdjustItem(null)} className="btn-secondary text-xs">
                Cancel
              </button>
              <button type="submit" className="btn-primary text-xs">
                Apply
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
