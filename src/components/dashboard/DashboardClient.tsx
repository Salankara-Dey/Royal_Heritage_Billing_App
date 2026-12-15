"use client";

import { useState, useCallback, useEffect } from "react";
import Link from "next/link";
import dynamic from "next/dynamic";
import { RefreshCw, CalendarPlus, UserPlus } from "lucide-react";
import { toast } from "sonner";
import KpiCards from "@/components/dashboard/KpiCards";
import FloorMap, { FloorMapRoom } from "@/components/rooms/FloorMap";
import RecentActivity from "@/components/dashboard/RecentActivity";
import PendingPayments from "@/components/dashboard/PendingPayments";
import { apiFetchJson } from "@/lib/net/api-fetch";
import type { DashboardKpis } from "@/types";

const RevenueChart = dynamic(() => import("@/components/dashboard/RevenueChart"), {
  ssr: false,
  loading: () => (
    <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5 h-[274px] animate-pulse" />
  ),
});

const OccupancyChart = dynamic(() => import("@/components/dashboard/OccupancyChart"), {
  ssr: false,
  loading: () => (
    <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5 h-[274px] animate-pulse" />
  ),
});

export interface DashboardResponse {
  kpis: DashboardKpis;
  rooms: FloorMapRoom[];
  revenueSeries: { day: string; revenue: number }[];
  occupancySeries: { day: string; occupancy: number }[];
  pendingPaymentsList: any[];
  recentActivity: any[];
}

export default function DashboardClient({
  initialData,
}: {
  initialData: DashboardResponse;
}) {
  const [data, setData] = useState<DashboardResponse>(initialData);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    setData(initialData);
  }, [initialData]);

  const load = useCallback(async () => {
    setRefreshing(true);
    try {
      const { res, data: next } = await apiFetchJson<DashboardResponse>(
        "/api/dashboard",
        { cache: "no-store" }
      );
      if (!res.ok) {
        toast.error((next as any)?.message ?? "Failed to refresh dashboard");
        return;
      }
      setData(next);
      window.dispatchEvent(new Event("rh:refresh-alerts"));
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Network error while refreshing");
    } finally {
      setRefreshing(false);
    }
  }, []);

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-serif text-2xl font-bold text-slate-900">
            Hotel Operations Dashboard
          </h1>
          <p className="text-slate-500 text-sm">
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
            disabled={refreshing}
            className="btn-secondary text-xs"
          >
            <RefreshCw size={13} className={refreshing ? "animate-spin" : ""} /> Refresh
          </button>
          <Link href="/guests/new" className="btn-secondary text-xs">
            <UserPlus size={13} /> Register Guest
          </Link>
          <Link href="/reservations/new" className="btn-primary text-xs">
            <CalendarPlus size={13} /> New Booking
          </Link>
        </div>
      </div>

      {/* KPI strip */}
      <KpiCards kpis={data.kpis} loading={false} />

      {/* Floor map */}
      <section>
        <div className="flex items-center justify-between mb-3">
          <h2 className="font-serif text-lg font-bold text-slate-900">
            Live 3-Floor Room Matrix (Click any room for actions)
          </h2>
          <Link href="/rooms" className="text-xs font-semibold text-navy-700 hover:underline">
            Table view
          </Link>
        </div>
        <FloorMap rooms={data.rooms} onRefresh={load} />
      </section>

      {/* Charts row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <RevenueChart data={data.revenueSeries} />
        <OccupancyChart data={data.occupancySeries} />
      </div>

      {/* Bottom row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <PendingPayments items={data.pendingPaymentsList} />
        <RecentActivity items={data.recentActivity} />
      </div>
    </div>
  );
}
