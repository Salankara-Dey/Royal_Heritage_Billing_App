"use client";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import dynamic from "next/dynamic";
import { RefreshCw, CalendarPlus, UserPlus } from "lucide-react";
import KpiCards from "@/components/dashboard/KpiCards";
import FloorMap, { FloorMapRoom } from "@/components/rooms/FloorMap";
import RecentActivity from "@/components/dashboard/RecentActivity";
import PendingPayments from "@/components/dashboard/PendingPayments";
import HousekeepingSummary from "@/components/dashboard/HousekeepingSummary";
import LowStockAlerts from "@/components/dashboard/LowStockAlerts";
import type { DashboardKpis } from "@/types";

const RevenueChart = dynamic(() => import("@/components/dashboard/RevenueChart"), {
  ssr: false,
  loading: () => <div className="bg-white rounded-2xl border shadow-sm p-5 h-[274px] animate-pulse" />,
});

const OccupancyChart = dynamic(() => import("@/components/dashboard/OccupancyChart"), {
  ssr: false,
  loading: () => <div className="bg-white rounded-2xl border shadow-sm p-5 h-[274px] animate-pulse" />,
});

interface DashboardResponse {
  kpis: DashboardKpis & { cleaningRooms?: number; readyRooms?: number };
  rooms: FloorMapRoom[];
  revenueSeries: { day: string; revenue: number }[];
  occupancySeries: { day: string; occupancy: number }[];
  pendingPaymentsList: any[];
  lowStockList: any[];
  recentActivity: any[];
}

export default function DashboardPage() {
  const [data, setData] = useState<DashboardResponse | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/dashboard", { cache: "no-store" });
      if (res.ok) setData(await res.json());
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const kpis: DashboardKpis = data?.kpis ?? {
    availableRooms: 15,
    occupiedRooms: 0,
    reservedRooms: 0,
    occupancyPercent: 0,
    arrivalsToday: 0,
    departuresToday: 0,
    revenueToday: 0,
    revenueMtd: 0,
    pendingPayments: 0,
    adr: 0,
    revpar: 0,
    avgLengthOfStay: 0,
    dirtyRooms: 0,
    maintenanceRooms: 0,
    lowStockItems: 0,
  };

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Greeting + quick actions */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-serif text-2xl text-navy-700">Hotel Operations Dashboard</h1>
          <p className="text-muted-foreground text-sm">
            {new Date().toLocaleDateString("en-IN", {
              weekday: "long",
              year: "numeric",
              month: "long",
              day: "numeric",
            })}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={load}
            className="border border-navy-200 text-navy-700 hover:bg-navy-50 text-xs px-3 py-2 rounded-lg flex items-center gap-1.5"
          >
            <RefreshCw size={13} className={loading ? "animate-spin" : ""} /> Refresh
          </button>
          <Link
            href="/guests/new"
            className="border border-navy-300 text-navy-700 hover:bg-navy-50 text-xs px-3 py-2 rounded-lg flex items-center gap-1.5"
          >
            <UserPlus size={13} /> Register Guest
          </Link>
          <Link
            href="/reservations/new"
            className="bg-navy-700 hover:bg-navy-800 text-white text-xs px-3.5 py-2 rounded-lg flex items-center gap-1.5"
          >
            <CalendarPlus size={13} /> New Booking
          </Link>
        </div>
      </div>

      {/* KPI strip */}
      <KpiCards kpis={kpis} loading={loading && !data} />

      {/* Floor map */}
      <section>
        <div className="flex items-center justify-between mb-3">
          <h2 className="font-serif text-lg text-navy-700">Live 3-Floor Room Matrix (Click any room for actions)</h2>
          <Link href="/rooms" className="text-xs text-navy-600 hover:underline">
            Table View →
          </Link>
        </div>
        <FloorMap rooms={data?.rooms ?? []} onRefresh={load} />
      </section>

      {/* Charts row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <RevenueChart data={data?.revenueSeries ?? []} />
        <OccupancyChart data={data?.occupancySeries ?? []} />
      </div>

      {/* Bottom row */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        <PendingPayments items={data?.pendingPaymentsList ?? []} />
        <HousekeepingSummary
          dirty={kpis.dirtyRooms}
          cleaning={data?.kpis.cleaningRooms ?? 0}
          ready={data?.kpis.readyRooms ?? kpis.availableRooms}
          maintenance={kpis.maintenanceRooms}
        />
        <LowStockAlerts items={data?.lowStockList ?? []} />
      </div>

      {/* Audit trail */}
      <RecentActivity items={data?.recentActivity ?? []} />
    </div>
  );
}
