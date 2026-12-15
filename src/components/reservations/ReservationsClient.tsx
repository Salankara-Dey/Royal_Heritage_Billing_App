"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import Link from "next/link";
import { CalendarDays, List, Search, Plus } from "lucide-react";
import { toast } from "sonner";
import { DataTable, DataColumn } from "@/components/ui/DataTable";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { TapeChart } from "@/components/reservations/TapeChart";
import { BookingDrawer } from "@/components/reservations/BookingDrawer";
import { apiFetchJson } from "@/lib/net/api-fetch";

const TABS = [
  { id: "ALL",              label: "All" },
  { id: "arrivals_today",   label: "Arrivals Today" },
  { id: "departures_today", label: "Departures Today" },
  { id: "in_house",         label: "In-House" },
  { id: "CONFIRMED",        label: "Confirmed" },
];

export default function ReservationsClient({
  initialReservations,
  initialRooms,
  initialServices,
  initialQuery = "",
}: {
  initialReservations: any[];
  initialRooms: any[];
  initialServices: any[];
  initialQuery?: string;
}) {
  const [viewMode, setViewMode] = useState<"tape" | "list">("tape");
  const [tab, setTab] = useState("ALL");
  const [q, setQ] = useState(initialQuery);
  const [rows, setRows] = useState<any[]>(initialReservations);
  const [rooms] = useState<any[]>(initialRooms);
  const [services] = useState<any[]>(initialServices);
  const [loading, setLoading] = useState(false);
  const [drawerResId, setDrawerResId] = useState<string | null>(null);
  const didMountRef = useRef(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (tab === "arrivals_today" || tab === "departures_today" || tab === "in_house") {
        params.set("date", tab);
      } else if (tab !== "ALL") {
        params.set("status", tab);
      }
      if (q.trim()) params.set("q", q.trim());

      const { res, data } = await apiFetchJson<any[]>(
        `/api/reservations?${params.toString()}`,
        { cache: "no-store" }
      );
      if (res.ok && Array.isArray(data)) {
        setRows(data);
      } else {
        toast.error((data as any)?.message ?? "Could not load reservations");
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Network error loading reservations");
    } finally {
      setLoading(false);
    }
  }, [tab, q]);

  useEffect(() => {
    if (!didMountRef.current) {
      didMountRef.current = true;
      return;
    }
    const t = setTimeout(() => {
      load();
    }, q ? 250 : 0);
    return () => clearTimeout(t);
  }, [load, q]);

  const handleUpdated = useCallback(() => {
    load();
    window.dispatchEvent(new Event("rh:refresh-alerts"));
  }, [load]);

  const columns: DataColumn<any>[] = [
    {
      key: "ref",
      header: "Booking Ref",
      render: (r) => (
        <span className="font-mono text-xs font-bold text-navy-700 tabular-nums">
          {r.bookingRef}
        </span>
      ),
    },
    {
      key: "guest",
      header: "Guest",
      render: (r) => (
        <div>
          <div className="font-semibold text-slate-900">{r.guest.name}</div>
          <div className="text-xs text-slate-500 tabular-nums">{r.guest.mobile}</div>
        </div>
      ),
    },
    {
      key: "channel",
      header: "Channel",
      render: (r) => <StatusBadge status={r.source} />,
    },
    {
      key: "room",
      header: "Room",
      render: (r) => (
        <span className="text-xs">
          <strong className="tabular-nums text-slate-900">{r.room.number}</strong> · {r.room.roomType.name}
        </span>
      ),
    },
    {
      key: "dates",
      header: "Stay Dates",
      render: (r) => (
        <div className="text-xs tabular-nums">
          <div className="font-medium text-slate-800">
            {new Date(r.checkInDate).toLocaleDateString("en-IN", { day: "2-digit", month: "short" })} →{" "}
            {new Date(r.checkOutDate).toLocaleDateString("en-IN", { day: "2-digit", month: "short" })}
          </div>
          <div className="text-slate-400">{r.totalNights} night{r.totalNights > 1 ? "s" : ""}</div>
        </div>
      ),
    },
    {
      key: "balance",
      header: "Balance Due",
      align: "right",
      render: (r) => {
        const due = r.folio?.balanceDue ?? 0;
        return (
          <div className="tabular-nums">
            <div className={`font-bold text-xs ${due > 0 ? "text-amber-700" : "text-emerald-700"}`}>
              {due > 0 ? `₹${due.toLocaleString("en-IN")}` : "Settled"}
            </div>
            <div className="text-[10px] text-slate-400">
              of ₹{(r.folio?.grandTotal ?? 0).toLocaleString("en-IN")}
            </div>
          </div>
        );
      },
    },
    {
      key: "status",
      header: "Status",
      render: (r) => <StatusBadge status={r.status} dot />,
    },
    {
      key: "actions",
      header: "Actions",
      align: "right",
      render: (r) => (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            setDrawerResId(r.id);
          }}
          className="text-xs font-semibold text-navy-700 hover:underline"
        >
          Open folio
        </button>
      ),
    },
  ];

  return (
    <div className="space-y-5 animate-fade-in">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-serif text-2xl font-bold text-slate-900">
            Reservations &amp; Tape Chart
          </h1>
          <p className="text-slate-500 text-sm">
            Visual room calendar, channel tracking, check-ins, and guest folios
          </p>
        </div>

        <div className="flex items-center gap-2">
          {/* View Toggle */}
          <div className="inline-flex bg-slate-100 border border-slate-200 p-0.5 rounded-lg">
            <button
              type="button"
              onClick={() => setViewMode("tape")}
              className={`px-3 py-1.5 text-xs font-medium rounded-md flex items-center gap-1.5 transition-colors ${
                viewMode === "tape"
                  ? "bg-white text-slate-900 shadow-sm"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              <CalendarDays size={13} /> Tape Chart
            </button>
            <button
              type="button"
              onClick={() => setViewMode("list")}
              className={`px-3 py-1.5 text-xs font-medium rounded-md flex items-center gap-1.5 transition-colors ${
                viewMode === "list"
                  ? "bg-white text-slate-900 shadow-sm"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              <List size={13} /> List View
            </button>
          </div>

          <Link href="/reservations/new" className="btn-primary text-xs">
            <Plus size={14} /> New Reservation
          </Link>
        </div>
      </div>

      {/* Filters + Search */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex gap-1 bg-slate-100 border border-slate-200 p-1 rounded-lg w-fit flex-wrap">
          {TABS.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`px-3 py-1 text-xs rounded-md transition-colors ${
                tab === t.id
                  ? "bg-white shadow-sm font-semibold text-navy-800"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div className="relative w-64">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search ref, guest, room…"
            className="w-full pl-9 pr-3 py-1.5 border border-slate-200 rounded-lg text-xs bg-white focus:outline-none focus:ring-2 focus:ring-navy-500/20"
          />
        </div>
      </div>

      {viewMode === "tape" ? (
        <TapeChart
          rooms={rooms}
          reservations={rows}
          onSelectReservation={(id) => setDrawerResId(id)}
        />
      ) : (
        <DataTable
          columns={columns}
          data={rows}
          rowKey={(r) => r.id}
          loading={loading}
          onRowClick={(r) => setDrawerResId(r.id)}
          emptyTitle="No reservations match your filter"
          emptyDescription="Create a walk-in, direct, or OTA reservation to see it on the front-desk ledger."
          emptyActionLabel="+ New Reservation"
          emptyActionHref="/reservations/new"
        />
      )}

      <BookingDrawer
        reservationId={drawerResId}
        rooms={rooms}
        services={services}
        onClose={() => setDrawerResId(null)}
        onUpdated={handleUpdated}
      />
    </div>
  );
}
