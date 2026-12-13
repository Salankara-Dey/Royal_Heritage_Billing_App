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
    { label: "Dirty", count: dirty, color: "text-orange-700 bg-orange-50 border border-orange-200" },
    { label: "Cleaning", count: cleaning, color: "text-violet-700 bg-violet-50 border border-violet-200" },
    { label: "Ready / Clean", count: ready, color: "text-emerald-700 bg-emerald-50 border border-emerald-200" },
    { label: "Out of Order", count: maintenance, color: "text-rose-700 bg-rose-50 border border-rose-200" },
  ];
  return (
    <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5">
      <div className="flex items-center justify-between mb-3">
        <h3 className="font-semibold text-slate-900 text-sm flex items-center gap-2">
          <Sparkles size={14} className="text-violet-600" /> Housekeeping Status
        </h3>
        <Link href="/housekeeping" className="text-xs font-medium text-navy-600 hover:underline">
          Board →
        </Link>
      </div>
      <div className="grid grid-cols-2 gap-2.5">
        {stats.map((s) => (
          <div key={s.label} className={`rounded-lg p-3 ${s.color}`}>
            <p className="text-xl font-bold tabular-nums">{s.count}</p>
            <p className="text-xs font-medium">{s.label}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
