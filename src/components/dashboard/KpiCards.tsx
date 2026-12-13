"use client";

import type { DashboardKpis } from "@/types";

interface Props {
  kpis: DashboardKpis;
  loading?: boolean;
}

export default function KpiCards({ kpis, loading = false }: Props) {
  const cards = [
    {
      label: "Occupancy Rate",
      value: `${kpis.occupancyPercent}%`,
      sub: `${kpis.occupiedRooms} / 15 occupied`,
      accent: "border-t-blue-500",
      vColor: "text-slate-900",
    },
    {
      label: "Available Now",
      value: String(kpis.availableRooms),
      sub: `${kpis.reservedRooms} reserved`,
      accent: "border-t-emerald-500",
      vColor: "text-emerald-700",
    },
    {
      label: "Arrivals Today",
      value: String(kpis.arrivalsToday),
      sub: "expected check-ins",
      accent: "border-t-amber-500",
      vColor: "text-slate-900",
    },
    {
      label: "Departures Today",
      value: String(kpis.departuresToday),
      sub: "expected check-outs",
      accent: "border-t-violet-500",
      vColor: "text-slate-900",
    },
    {
      label: "Revenue Today",
      value: `₹${kpis.revenueToday.toLocaleString("en-IN")}`,
      sub: "collected today",
      accent: "border-t-navy-600",
      vColor: "text-navy-800",
    },
    {
      label: "Pending Balance",
      value: `₹${kpis.pendingPayments.toLocaleString("en-IN")}`,
      sub: "open folios",
      accent: "border-t-rose-500",
      vColor: "text-rose-700",
    },
    {
      label: "ADR",
      value: `₹${kpis.adr.toLocaleString("en-IN")}`,
      sub: "avg daily rate",
      accent: "border-t-gold-500",
      vColor: "text-slate-900",
    },
    {
      label: "RevPAR",
      value: `₹${kpis.revpar.toLocaleString("en-IN")}`,
      sub: "rev / avail. room",
      accent: "border-t-teal-500",
      vColor: "text-slate-900",
    },
  ];

  if (loading) {
    return (
      <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-8 gap-3">
        {Array.from({ length: 8 }).map((_, i) => (
          <div key={i} className="kpi-card h-24 animate-pulse bg-white">
            <div className="h-3 w-16 bg-slate-100 rounded" />
            <div className="h-6 w-12 bg-slate-200 rounded mt-1" />
            <div className="h-2.5 w-20 bg-slate-100 rounded mt-auto" />
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-8 gap-3">
      {cards.map((c) => (
        <div key={c.label} className={`kpi-card border-t-2 ${c.accent}`}>
          <span className="kpi-label">{c.label}</span>
          <span className={`kpi-value text-xl tabular-nums ${c.vColor}`}>{c.value}</span>
          <span className="text-[11px] text-slate-500 tabular-nums">{c.sub}</span>
        </div>
      ))}
    </div>
  );
}
