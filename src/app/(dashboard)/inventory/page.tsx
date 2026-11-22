// Inventory management page (re-purposed from electronics billing app)
import { Metadata } from "next";
import { Package, AlertTriangle, Plus } from "lucide-react";

export const metadata: Metadata = { title: "Inventory" };

const CATEGORIES = ["All", "Linen", "Toiletries", "Minibar", "Cleaning", "Stationery", "Other"];

export default function InventoryPage() {
  return (
    <div className="space-y-5 animate-fade-in">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-serif text-2xl text-navy-700">Inventory</h1>
          <p className="text-muted-foreground text-sm">
            Consumables, linen, toiletries and minibar stock
          </p>
        </div>
        <div className="flex gap-2">
          <a
            href="/inventory/purchase"
            className="border border-navy-300 text-navy-700 text-sm px-4 py-2 rounded-lg hover:bg-navy-50 transition-colors"
          >
            Record Purchase
          </a>
          <a
            href="/inventory/new"
            className="bg-navy-700 text-white text-sm px-4 py-2 rounded-lg hover:bg-navy-800 transition-colors flex items-center gap-1"
          >
            <Plus size={14} /> Add Item
          </a>
        </div>
      </div>

      {/* Alert strip */}
      <div className="bg-amber-50 border border-amber-300 rounded-xl px-4 py-3 flex items-center gap-3">
        <AlertTriangle size={16} className="text-amber-600 shrink-0" />
        <span className="text-sm text-amber-800">
          <strong>0 items</strong> are below reorder level. Check the Low Stock tab.
        </span>
      </div>

      {/* Category filter */}
      <div className="flex gap-2 flex-wrap">
        {CATEGORIES.map((cat) => (
          <button
            key={cat}
            className="px-3 py-1 text-sm border rounded-full hover:bg-navy-50 hover:border-navy-400 transition-colors"
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Table */}
      <div className="bg-white rounded-2xl border shadow-sm overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-navy-700 text-gold-100">
            <tr>
              {[
                "Item",
                "Category",
                "Unit",
                "Opening Stock",
                "In",
                "Out",
                "Current Stock",
                "Reorder Level",
                "Status",
                "Actions",
              ].map((h) => (
                <th key={h} className="px-4 py-3 text-left text-xs uppercase font-medium tracking-wide">
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {/* Sample rows */}
            {[
              { name: "Bath Towel", cat: "Linen", unit: "pcs", stock: 120, reorder: 20, ok: true },
              { name: "Shampoo (30ml)", cat: "Toiletries", unit: "pcs", stock: 8, reorder: 30, ok: false },
              { name: "Mineral Water 500ml", cat: "Minibar", unit: "bottles", stock: 45, reorder: 30, ok: true },
              { name: "Toilet Cleaner 1L", cat: "Cleaning", unit: "bottles", stock: 12, reorder: 10, ok: true },
            ].map((item) => (
              <tr key={item.name} className="border-b hover:bg-gray-50">
                <td className="px-4 py-3 font-medium flex items-center gap-2">
                  <Package size={14} className="text-muted-foreground" />
                  {item.name}
                </td>
                <td className="px-4 py-3 text-muted-foreground">{item.cat}</td>
                <td className="px-4 py-3 text-muted-foreground">{item.unit}</td>
                <td className="px-4 py-3">—</td>
                <td className="px-4 py-3 text-emerald-600">+0</td>
                <td className="px-4 py-3 text-red-500">-0</td>
                <td className="px-4 py-3 font-semibold">{item.stock}</td>
                <td className="px-4 py-3">{item.reorder}</td>
                <td className="px-4 py-3">
                  {item.ok ? (
                    <span className="badge-available px-2 py-0.5 rounded-full text-xs">OK</span>
                  ) : (
                    <span className="badge-maintenance px-2 py-0.5 rounded-full text-xs">Low Stock</span>
                  )}
                </td>
                <td className="px-4 py-3">
                  <button className="text-xs text-navy-600 hover:underline">Edit</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
