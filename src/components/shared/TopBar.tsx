"use client";

import { useState, useEffect } from "react";
import { Bell, Menu, Search, AlertTriangle, Sparkles, Receipt } from "lucide-react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useUIStore } from "@/store";

interface TopBarProps {
  user: { name: string; role: string };
}

interface AlertsData {
  dirtyRooms: number;
  lowStockItems: number;
  pendingInvoices: number;
}

export default function TopBar({ user }: TopBarProps) {
  const router = useRouter();
  const { setSidebarOpen } = useUIStore();
  const [query, setQuery] = useState("");
  const [showAlerts, setShowAlerts] = useState(false);
  const [alerts, setAlerts] = useState<AlertsData>({
    dirtyRooms: 0,
    lowStockItems: 0,
    pendingInvoices: 0,
  });

  useEffect(() => {
    fetch("/api/dashboard")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d?.kpis) {
          setAlerts({
            dirtyRooms: d.kpis.dirtyRooms ?? 0,
            lowStockItems: d.kpis.lowStockItems ?? 0,
            pendingInvoices: d.pendingPaymentsList?.length ?? 0,
          });
        }
      })
      .catch(() => {});
  }, []);

  const totalAlerts = alerts.dirtyRooms + alerts.lowStockItems + alerts.pendingInvoices;

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const q = query.trim();
    if (!q) return;
    if (/^[123]0[1-5]$/.test(q)) {
      router.push(`/rooms/${q}`);
    } else if (/^RH\d+/i.test(q)) {
      router.push(`/reservations?q=${encodeURIComponent(q)}`);
    } else {
      router.push(`/guests?q=${encodeURIComponent(q)}`);
    }
  };

  return (
    <header className="h-14 bg-white border-b flex items-center justify-between px-4 md:px-6 shrink-0 shadow-sm relative z-30">
      {/* Left: hamburger (mobile) + search */}
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={() => setSidebarOpen(true)}
          className="md:hidden p-1.5 rounded-lg hover:bg-gray-100 text-navy-700"
          aria-label="Open menu"
        >
          <Menu size={20} />
        </button>
        <form onSubmit={handleSearch} className="relative hidden sm:block">
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search guest, room (205), or ref (RH…)…"
            className="pl-9 pr-4 py-1.5 border rounded-lg text-sm w-72 focus:outline-none focus:ring-2 focus:ring-navy-500"
          />
        </form>
      </div>

      {/* Right: notifications + user */}
      <div className="flex items-center gap-3">
        <div className="relative">
          <button
            type="button"
            onClick={() => setShowAlerts((v) => !v)}
            className="relative p-1.5 rounded-lg hover:bg-gray-100 text-navy-700"
            aria-label="Notifications"
          >
            <Bell size={18} />
            {totalAlerts > 0 && (
              <span className="absolute top-1 right-1 w-2 h-2 bg-red-500 rounded-full" />
            )}
          </button>

          {showAlerts && (
            <div className="absolute right-0 mt-2 w-72 bg-white border rounded-xl shadow-lg p-3 space-y-2 text-xs z-50">
              <div className="flex items-center justify-between border-b pb-2">
                <span className="font-semibold text-navy-700">Operational Alerts</span>
                <span className="text-muted-foreground">{totalAlerts} active</span>
              </div>
              <Link
                href="/housekeeping"
                onClick={() => setShowAlerts(false)}
                className="flex items-center justify-between p-2 rounded-lg hover:bg-gray-50"
              >
                <span className="flex items-center gap-2 text-orange-700">
                  <Sparkles size={14} /> Dirty Rooms
                </span>
                <span className="font-bold">{alerts.dirtyRooms}</span>
              </Link>
              <Link
                href="/inventory"
                onClick={() => setShowAlerts(false)}
                className="flex items-center justify-between p-2 rounded-lg hover:bg-gray-50"
              >
                <span className="flex items-center gap-2 text-red-700">
                  <AlertTriangle size={14} /> Low Stock Items
                </span>
                <span className="font-bold">{alerts.lowStockItems}</span>
              </Link>
              <Link
                href="/billing"
                onClick={() => setShowAlerts(false)}
                className="flex items-center justify-between p-2 rounded-lg hover:bg-gray-50"
              >
                <span className="flex items-center gap-2 text-amber-700">
                  <Receipt size={14} /> Pending Invoices
                </span>
                <span className="font-bold">{alerts.pendingInvoices}</span>
              </Link>
            </div>
          )}
        </div>

        <Link href="/settings" className="flex items-center gap-2 pl-3 border-l hover:opacity-80">
          <div className="w-7 h-7 rounded-full bg-navy-700 flex items-center justify-center text-white text-xs font-bold uppercase">
            {user.name.charAt(0)}
          </div>
          <div className="hidden md:block text-xs">
            <p className="font-medium text-navy-700">{user.name}</p>
            <p className="text-muted-foreground capitalize">{user.role.toLowerCase().replace("_", " ")}</p>
          </div>
        </Link>
      </div>
    </header>
  );
}
