"use client";

import Link from "next/link";
import { Package } from "lucide-react";

interface LowStockItem {
  id: string;
  name: string;
  unit: string;
  stock: number;
  reorder: number;
}

export default function LowStockAlerts({ items }: { items: LowStockItem[] }) {
  return (
    <div className="bg-white rounded-2xl border shadow-sm p-5">
      <div className="flex items-center justify-between mb-3">
        <h3 className="font-semibold text-navy-700 text-sm flex items-center gap-2">
          <Package size={14} className="text-red-500" /> Low Stock Alerts
        </h3>
        <Link href="/inventory" className="text-xs text-navy-600 hover:underline">
          Restock
        </Link>
      </div>
      {items.length === 0 ? (
        <p className="text-xs text-muted-foreground py-4 text-center">All items stocked well ✓</p>
      ) : (
        <ul className="space-y-2.5">
          {items.slice(0, 5).map((i) => (
            <li key={i.id} className="text-sm">
              <div className="flex justify-between">
                <span className="text-navy-700 font-medium">{i.name}</span>
                <span className="text-red-600 font-semibold">
                  {i.stock} {i.unit}
                </span>
              </div>
              <div className="mt-1 h-1.5 bg-gray-100 rounded-full overflow-hidden">
                <div
                  className="h-full bg-red-400 rounded-full"
                  style={{ width: `${Math.min((i.stock / Math.max(1, i.reorder)) * 100, 100)}%` }}
                />
              </div>
              <p className="text-[10px] text-muted-foreground">Reorder at {i.reorder} {i.unit}</p>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
