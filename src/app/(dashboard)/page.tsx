// Dashboard home – Admin KPI overview
import { Metadata } from "next";
import KpiCards from "@/components/dashboard/KpiCards";
import FloorMap from "@/components/rooms/FloorMap";
import RevenueChart from "@/components/dashboard/RevenueChart";
import OccupancyChart from "@/components/dashboard/OccupancyChart";
import RecentActivity from "@/components/dashboard/RecentActivity";
import PendingPayments from "@/components/dashboard/PendingPayments";
import HousekeepingSummary from "@/components/dashboard/HousekeepingSummary";
import LowStockAlerts from "@/components/dashboard/LowStockAlerts";

export const metadata: Metadata = { title: "Dashboard" };

// In a real app this data would be fetched from the DB server-side.
// For now we export a placeholder page; real data fetching goes in
// each sub-component via React Server Component or SWR.
export default function DashboardPage() {
  return (
    <div className="space-y-6 animate-fade-in">
      {/* Greeting + date */}
      <div>
        <h1 className="font-serif text-2xl text-navy-700">Good morning, Admin 👋</h1>
        <p className="text-muted-foreground text-sm">
          {new Date().toLocaleDateString("en-IN", {
            weekday: "long",
            year: "numeric",
            month: "long",
            day: "numeric",
          })}
        </p>
      </div>

      {/* KPI strip */}
      <KpiCards />

      {/* Floor map */}
      <section>
        <h2 className="font-serif text-lg text-navy-700 mb-3">Floor Map</h2>
        <FloorMap />
      </section>

      {/* Charts row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <RevenueChart />
        <OccupancyChart />
      </div>

      {/* Bottom row */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        <PendingPayments />
        <HousekeepingSummary />
        <LowStockAlerts />
      </div>

      {/* Audit trail (admin only) */}
      <RecentActivity />
    </div>
  );
}
