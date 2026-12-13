"use client";

import type { DashboardKpis } from "@/types";

interface Props {
  kpis: DashboardKpis;
}

export default function KpiCards({ kpis }: Props) {
  const cards = [
    {
      label: "Available Rooms",
      value: String(kpis.availableRooms),
      sub: "of 15 total",
      color: "border-l-emerald-500",
      vColor: "text-emerald-600",
    },
    {
      label: "Occupied",
      value: String(kpis.occupiedRooms),
      sub: `${kpis.occupancyPercent}% occupancy`,
      color: "border-l-blue-500",
      vColor: "text-blue-600",
    },
    {
      label: "Arrivals Today",
      value: String(kpis.arrivalsToday),
      sub: "expected",
      color: "border-l-amber-500",
      vColor: "text-amber-600",
    },
    {
      label: "Departures Today",
      value: String(kpis.departuresToday),
      sub: "expected",
      color: "border-l-purple-500",
      vColor: "text-purple-600",
    },
    {
      label: "Revenue Today",
      value: `₹${kpis.revenueToday.toLocaleString("en-IN")}`,
      sub: "collected today",
      color: "border-l-navy-500",
      vColor: "text-navy-700",
    },
    {
      label: "Pending Payments",
      value: `₹${kpis.pendingPayments.toLocaleString("en-IN")}`,
      sub: "unsettled",
      color: "border-l-red-500",
      vColor: "text-red-600",
    },
    {
      label: "ADR",
      value: `₹${kpis.adr.toLocaleString("en-IN")}`,
      sub: "avg daily rate",
      color: "border-l-gold-500",
      vColor: "text-gold-600",
    },
    {
      label: "RevPAR",
      value: `₹${kpis.revpar.toLocaleString("en-IN")}`,
      sub: "rev / avail. room",
      color: "border-l-teal-500",
      vColor: "text-teal-600",
    },
  ];

  return (
    <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-8 gap-3">
      {cards.map((c) => (
        <div key={c.label} className={`kpi-card border-l-4 ${c.color}`}>
          <span className={`kpi-value text-xl ${c.vColor}`}>{c.value}</span>
          <span className="kpi-label text-[10px]">{c.label}</span>
          <span className="text-[10px] text-muted-foreground">{c.sub}</span>
        </div>
      ))}
    </div>
  );
}
