"use client";

import Link from "next/link";
import { Sparkles } from "lucide-react";

interface Props {
  dirty: number;
  cleaning: number;
  ready: number;
  maintenance: number;
}

export default function HousekeepingSummary({ dirty, cleaning, ready, maintenance }: Props) {
  const stats = [
    { label: "Dirty", count: dirty, color: "text-orange-600 bg-orange-50" },
    { label: "Cleaning", count: cleaning, color: "text-purple-600 bg-purple-50" },
    { label: "Ready", count: ready, color: "text-emerald-600 bg-emerald-50" },
    { label: "Maintenance", count: maintenance, color: "text-red-600 bg-red-50" },
  ];
  return (
    <div className="bg-white rounded-2xl border shadow-sm p-5">
      <div className="flex items-center justify-between mb-3">
        <h3 className="font-semibold text-navy-700 text-sm flex items-center gap-2">
          <Sparkles size={14} className="text-purple-500" /> Housekeeping
        </h3>
        <Link href="/housekeeping" className="text-xs text-navy-600 hover:underline">
          Manage
        </Link>
      </div>
      <div className="grid grid-cols-2 gap-2">
        {stats.map((s) => (
          <div key={s.label} className={`rounded-xl p-3 ${s.color}`}>
            <p className="text-xl font-bold">{s.count}</p>
            <p className="text-xs">{s.label}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
