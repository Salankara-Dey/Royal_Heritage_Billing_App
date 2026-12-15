"use client";

import { useState, useEffect, useCallback } from "react";
import {
  Bell,
  Menu,
  Search,
  Receipt,
  Plus,
  Building2,
  CalendarPlus,
  UserPlus,
  ChevronDown,
  LogIn,
  LogOut,
} from "lucide-react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useUIStore } from "@/store";
import { apiFetchJson } from "@/lib/net/api-fetch";

interface AlertsData {
  arrivalsToday: number;
  departuresToday: number;
  pendingInvoices: number;
}

interface TopBarProps {
  user: { name: string; role: string };
  initialAlerts?: AlertsData;
}

export default function TopBar({ user, initialAlerts }: TopBarProps) {
  const router = useRouter();
  const { setSidebarOpen } = useUIStore();
  const [query, setQuery] = useState("");
  const [showAlerts, setShowAlerts] = useState(false);
  const [showCreate, setShowCreate] = useState(false);
  const [alerts, setAlerts] = useState<AlertsData>(
    initialAlerts ?? {
      arrivalsToday: 0,
      departuresToday: 0,
      pendingInvoices: 0,
    }
  );

  useEffect(() => {
    if (initialAlerts) setAlerts(initialAlerts);
  }, [initialAlerts]);

  const refreshAlerts = useCallback(async () => {
    try {
      const { res, data } = await apiFetchJson<AlertsData>(
        "/api/alerts",
        { cache: "no-store" },
        { retries: 1, timeoutMs: 8000 }
      );
      if (res.ok && data) {
        setAlerts({
          arrivalsToday: data.arrivalsToday ?? 0,
          departuresToday: data.departuresToday ?? 0,
          pendingInvoices: data.pendingInvoices ?? 0,
        });
      }
    } catch {
      // Non-critical background header badge refresh
    }
  }, []);

  useEffect(() => {
    if (!initialAlerts) {
      refreshAlerts();
    }
    const onRefresh = () => {
      refreshAlerts();
    };
    window.addEventListener("rh:refresh-alerts", onRefresh);
    return () => window.removeEventListener("rh:refresh-alerts", onRefresh);
  }, [initialAlerts, refreshAlerts]);

  const totalAlerts = alerts.arrivalsToday + alerts.departuresToday + alerts.pendingInvoices;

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
    <header className="h-14 bg-white border-b border-slate-200 flex items-center justify-between px-4 md:px-6 shrink-0 relative z-30">
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={() => setSidebarOpen(true)}
          className="md:hidden p-1.5 rounded-lg hover:bg-slate-100 text-slate-700"
          aria-label="Open menu"
        >
          <Menu size={20} />
        </button>

        <div
          className="hidden lg:inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-slate-50 border border-slate-200 text-xs text-slate-700"
          title="Active Property"
        >
          <Building2 size={14} className="text-navy-700 shrink-0" />
          <span className="font-semibold text-slate-900">The Royal Heritage</span>
          <span className="text-slate-400">·</span>
          <span className="text-slate-500 tabular-nums">15 Rooms</span>
        </div>

        <form onSubmit={handleSearch} className="relative hidden sm:block">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search guest, room (205), or ref (RH…)…"
            className="pl-8 pr-3 py-1.5 bg-slate-50 focus:bg-white border border-slate-200 rounded-lg text-xs w-64 lg:w-72 text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-navy-500/20 focus:border-navy-500 transition-colors"
          />
        </form>
      </div>

      <div className="flex items-center gap-2.5">
        <div className="relative">
          <button
            type="button"
            onClick={() => {
              setShowCreate((v) => !v);
              setShowAlerts(false);
            }}
            className="bg-navy-700 hover:bg-navy-800 text-white text-xs font-medium px-3 py-1.5 rounded-lg flex items-center gap-1.5 shadow-sm transition-colors"
          >
            <Plus size={14} />
            <span className="hidden sm:inline">Quick Create</span>
            <ChevronDown size={12} className="opacity-80" />
          </button>

          {showCreate && (
            <div className="absolute right-0 mt-2 w-52 bg-white border border-slate-200 rounded-xl shadow-lg py-1.5 text-xs z-50">
              <Link
                href="/reservations/new"
                onClick={() => setShowCreate(false)}
                className="flex items-center gap-2.5 px-3.5 py-2 hover:bg-slate-50 text-slate-700"
              >
                <CalendarPlus size={14} className="text-navy-600" /> New Reservation
              </Link>
              <Link
                href="/guests/new"
                onClick={() => setShowCreate(false)}
                className="flex items-center gap-2.5 px-3.5 py-2 hover:bg-slate-50 text-slate-700"
              >
                <UserPlus size={14} className="text-emerald-600" /> Register Guest
              </Link>
              <Link
                href="/billing"
                onClick={() => setShowCreate(false)}
                className="flex items-center gap-2.5 px-3.5 py-2 hover:bg-slate-50 text-slate-700"
              >
                <Receipt size={14} className="text-amber-600" /> Issue Tax Invoice
              </Link>
            </div>
          )}
        </div>

        <div className="relative">
          <button
            type="button"
            onClick={() => {
              setShowAlerts((v) => !v);
              setShowCreate(false);
            }}
            className="relative p-2 rounded-lg hover:bg-slate-100 text-slate-600 transition-colors"
            aria-label="Notifications"
          >
            <Bell size={17} />
            {totalAlerts > 0 && (
              <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-amber-500 rounded-full ring-2 ring-white" />
            )}
          </button>

          {showAlerts && (
            <div className="absolute right-0 mt-2 w-72 bg-white border border-slate-200 rounded-xl shadow-lg p-3 space-y-1.5 text-xs z-50">
              <div className="flex items-center justify-between border-b border-slate-100 pb-2 mb-1">
                <span className="font-semibold text-slate-800">Front-Desk Summary</span>
                <span className="text-slate-500 tabular-nums">{totalAlerts} active</span>
              </div>
              <Link
                href="/reservations"
                onClick={() => setShowAlerts(false)}
                className="flex items-center justify-between p-2 rounded-lg hover:bg-slate-50"
              >
                <span className="flex items-center gap-2 text-emerald-700 font-medium">
                  <LogIn size={14} /> Arrivals Today
                </span>
                <span className="font-bold tabular-nums">{alerts.arrivalsToday}</span>
              </Link>
              <Link
                href="/reservations"
                onClick={() => setShowAlerts(false)}
                className="flex items-center justify-between p-2 rounded-lg hover:bg-slate-50"
              >
                <span className="flex items-center gap-2 text-blue-700 font-medium">
                  <LogOut size={14} /> Departures Today
                </span>
                <span className="font-bold tabular-nums">{alerts.departuresToday}</span>
              </Link>
              <Link
                href="/billing"
                onClick={() => setShowAlerts(false)}
                className="flex items-center justify-between p-2 rounded-lg hover:bg-slate-50"
              >
                <span className="flex items-center gap-2 text-amber-700 font-medium">
                  <Receipt size={14} /> Pending Invoices
                </span>
                <span className="font-bold tabular-nums">{alerts.pendingInvoices}</span>
              </Link>
            </div>
          )}
        </div>

        <Link href="/settings" className="flex items-center gap-2.5 pl-3 border-l border-slate-200 hover:opacity-85">
          <div className="w-8 h-8 rounded-full bg-navy-700 flex items-center justify-center text-white text-xs font-bold uppercase shadow-sm">
            {user.name.charAt(0)}
          </div>
          <div className="hidden md:block text-xs leading-tight">
            <p className="font-semibold text-slate-800">{user.name}</p>
            <p className="text-slate-500 capitalize text-[11px]">{user.role.toLowerCase().replace(/_/g, " ")}</p>
          </div>
        </Link>
      </div>
    </header>
  );
}
