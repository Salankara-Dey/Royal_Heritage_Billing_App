"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, Plus, Trash2, Loader2 } from "lucide-react";
import { toast } from "sonner";

export default function RecordPurchasePage() {
  const router = useRouter();
  const [items, setItems] = useState<any[]>([]);
  const [vendorName, setVendorName] = useState("");
  const [invoiceNo, setInvoiceNo] = useState("");
  const [notes, setNotes] = useState("");
  const [lines, setLines] = useState([{ inventoryItemId: "", quantity: 10, unitCost: 0 }]);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    fetch("/api/inventory")
      .then((r) => (r.ok ? r.json() : { items: [] }))
      .then((d) => {
        const list = d.items ?? [];
        setItems(list);
        if (list[0]) {
          setLines([{ inventoryItemId: list[0].id, quantity: 10, unitCost: list[0].costPerUnit }]);
        }
      });
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const validLines = lines.filter((l) => l.inventoryItemId && l.quantity > 0);
    if (!vendorName.trim() || validLines.length === 0) {
      toast.error("Enter supplier name and at least one item");
      return;
    }
    setSaving(true);
    try {
      const res = await fetch("/api/inventory", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "RECORD_PURCHASE",
          vendorName,
          invoiceNo,
          notes,
          lines: validLines,
        }),
      });
      const j = await res.json();
      if (!res.ok) {
        toast.error(j.message ?? "Failed to record purchase");
        return;
      }
      toast.success(`Purchase ${j.purchaseRef} recorded & stock updated!`);
      router.push("/inventory");
    } finally {
      setSaving(false);
    }
  };

  const total = lines.reduce((s, l) => s + l.quantity * l.unitCost, 0);

  return (
    <div className="max-w-3xl mx-auto space-y-5 animate-fade-in">
      <div className="flex items-center gap-3">
        <Link href="/inventory" className="p-2 border rounded-lg hover:bg-gray-100">
          <ArrowLeft size={16} />
        </Link>
        <div>
          <h1 className="font-serif text-2xl text-navy-700">Record Supplier Purchase</h1>
          <p className="text-sm text-muted-foreground">Auto-increments stock levels and logs movement audit trail</p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="bg-white rounded-2xl border shadow-sm p-6 space-y-5">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="form-label">Vendor / Supplier Name *</label>
            <input required value={vendorName} onChange={(e) => setVendorName(e.target.value)} className="form-input" placeholder="e.g. Kalinga Hospitality Supplies" />
          </div>
          <div>
            <label className="form-label">Supplier Bill / Invoice No.</label>
            <input value={invoiceNo} onChange={(e) => setInvoiceNo(e.target.value)} className="form-input font-mono" placeholder="Optional" />
          </div>
        </div>

        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-sm font-semibold text-navy-700">Purchased Items</span>
            <button
              type="button"
              onClick={() => setLines((prev) => [...prev, { inventoryItemId: items[0]?.id ?? "", quantity: 10, unitCost: items[0]?.costPerUnit ?? 0 }])}
              className="text-xs text-navy-700 hover:underline flex items-center gap-1"
            >
              <Plus size={12} /> Add Line
            </button>
          </div>

          {lines.map((line, idx) => (
            <div key={idx} className="grid grid-cols-12 gap-2 items-center">
              <select
                value={line.inventoryItemId}
                onChange={(e) => {
                  const chosen = items.find((i) => i.id === e.target.value);
                  setLines((prev) =>
                    prev.map((l, i) =>
                      i === idx ? { ...l, inventoryItemId: e.target.value, unitCost: chosen?.costPerUnit ?? l.unitCost } : l
                    )
                  );
                }}
                className="col-span-6 form-input"
              >
                {items.map((it) => (
                  <option key={it.id} value={it.id}>{it.name} ({it.unit})</option>
                ))}
              </select>
              <input
                type="number"
                min={1}
                value={line.quantity}
                onChange={(e) =>
                  setLines((prev) => prev.map((l, i) => (i === idx ? { ...l, quantity: Number(e.target.value) } : l)))
                }
                placeholder="Qty"
                className="col-span-2 form-input"
              />
              <input
                type="number"
                min={0}
                step="0.01"
                value={line.unitCost}
                onChange={(e) =>
                  setLines((prev) => prev.map((l, i) => (i === idx ? { ...l, unitCost: Number(e.target.value) } : l)))
                }
                placeholder="Cost ₹"
                className="col-span-3 form-input"
              />
              <button
                type="button"
                onClick={() => setLines((prev) => prev.filter((_, i) => i !== idx))}
                className="col-span-1 text-red-500 hover:text-red-700 flex justify-center"
                disabled={lines.length === 1}
              >
                <Trash2 size={15} />
              </button>
            </div>
          ))}
        </div>

        <div>
          <label className="form-label">Notes</label>
          <input value={notes} onChange={(e) => setNotes(e.target.value)} className="form-input" placeholder="Optional delivery notes" />
        </div>

        <div className="flex items-center justify-between border-t pt-4">
          <div className="text-sm font-semibold text-navy-700">
            Total Purchase Value: ₹{total.toLocaleString("en-IN", { minimumFractionDigits: 2 })}
          </div>
          <button type="submit" disabled={saving} className="bg-navy-700 text-white px-6 py-2 rounded-lg text-sm flex items-center gap-2">
            {saving && <Loader2 size={14} className="animate-spin" />}
            Save Purchase
          </button>
        </div>
      </form>
    </div>
  );
}
