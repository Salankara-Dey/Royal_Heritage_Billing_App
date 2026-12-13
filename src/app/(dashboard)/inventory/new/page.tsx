"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, Loader2 } from "lucide-react";
import { toast } from "sonner";

export default function NewInventoryItemPage() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [category, setCategory] = useState("Toiletries");
  const [unit, setUnit] = useState("pcs");
  const [currentStock, setCurrentStock] = useState(0);
  const [reorderLevel, setReorderLevel] = useState(20);
  const [costPerUnit, setCostPerUnit] = useState(0);
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch("/api/inventory", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, category, unit, currentStock, reorderLevel, costPerUnit }),
      });
      const j = await res.json();
      if (!res.ok) {
        toast.error(j.message ?? "Failed to create item");
        return;
      }
      toast.success(`Added ${name} to inventory`);
      router.push("/inventory");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-xl mx-auto space-y-5 animate-fade-in">
      <div className="flex items-center gap-3">
        <Link href="/inventory" className="p-2 border rounded-lg hover:bg-gray-100">
          <ArrowLeft size={16} />
        </Link>
        <div>
          <h1 className="font-serif text-2xl text-navy-700">Add Inventory Item</h1>
          <p className="text-sm text-muted-foreground">Create a new stockable item for hotel operations</p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="bg-white rounded-2xl border shadow-sm p-6 grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="md:col-span-2">
          <label className="form-label">Item Name *</label>
          <input required value={name} onChange={(e) => setName(e.target.value)} className="form-input" placeholder="e.g. Dental Kit" />
        </div>
        <div>
          <label className="form-label">Category *</label>
          <select value={category} onChange={(e) => setCategory(e.target.value)} className="form-input">
            {["Linen", "Toiletries", "Minibar", "Cleaning", "Stationery", "Other"].map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="form-label">Unit *</label>
          <input required value={unit} onChange={(e) => setUnit(e.target.value)} className="form-input" placeholder="pcs, bottles, sets" />
        </div>
        <div>
          <label className="form-label">Opening Stock</label>
          <input type="number" min={0} value={currentStock} onChange={(e) => setCurrentStock(Number(e.target.value))} className="form-input" />
        </div>
        <div>
          <label className="form-label">Reorder Alert Level</label>
          <input type="number" min={0} value={reorderLevel} onChange={(e) => setReorderLevel(Number(e.target.value))} className="form-input" />
        </div>
        <div className="md:col-span-2">
          <label className="form-label">Cost Per Unit (₹)</label>
          <input type="number" min={0} step="0.01" value={costPerUnit} onChange={(e) => setCostPerUnit(Number(e.target.value))} className="form-input" />
        </div>
        <div className="md:col-span-2 flex justify-end gap-2 pt-2">
          <Link href="/inventory" className="px-4 py-2 border rounded-lg text-sm">Cancel</Link>
          <button type="submit" disabled={saving} className="bg-navy-700 text-white px-5 py-2 rounded-lg text-sm flex items-center gap-2">
            {saving && <Loader2 size={14} className="animate-spin" />}
            Create Item
          </button>
        </div>
      </form>
    </div>
  );
}
