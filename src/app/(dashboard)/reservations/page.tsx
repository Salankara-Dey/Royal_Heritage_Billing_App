"use client";

import { useState, useEffect, useCallback, Suspense } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { toast } from "sonner";
import { LogIn, LogOut, Receipt, PlusCircle, XCircle, Search, X } from "lucide-react";

const TABS = [
  { id: "ALL", label: "All" },
  { id: "arrivals_today", label: "Arrivals Today" },
  { id: "departures_today", label: "Departures Today" },
  { id: "in_house", label: "In-House" },
  { id: "CONFIRMED", label: "Confirmed" },
];

function ReservationsListContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [tab, setTab] = useState("ALL");
  const [q, setQ] = useState(searchParams.get("q") ?? "");
  const [rows, setRows] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [services, setServices] = useState<any[]>([]);

  // Charge modal state
  const [chargeRes, setChargeRes] = useState<any>(null);
  const [chargeDesc, setChargeDesc] = useState("");
  const [chargeQty, setChargeQty] = useState(1);
  const [chargeRate, setChargeRate] = useState(0);
  const [chargeGst, setChargeGst] = useState(18);
  const [serviceId, setServiceId] = useState("");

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

      const res = await fetch(`/api/reservations?${params.toString()}`, { cache: "no-store" });
      if (res.ok) setRows(await res.json());
    } finally {
      setLoading(false);
    }
  }, [tab, q]);

  useEffect(() => {
    const t = setTimeout(() => {
      load();
    }, q ? 250 : 0);
    return () => clearTimeout(t);
  }, [load, q]);

  useEffect(() => {
    fetch("/api/services")
      .then((r) => (r.ok ? r.json() : []))
      .then(setServices);
  }, []);

  const handleAction = async (id: string, action: "CHECK_IN" | "CHECK_OUT" | "CANCEL") => {
    const res = await fetch(`/api/reservations/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action }),
    });
    const j = await res.json();
    if (!res.ok) { toast.error(j.message ?? "Action failed"); return; }
    toast.success(
      action === "CHECK_IN"
        ? "Guest checked in!"
        : action === "CHECK_OUT"
        ? "Guest checked out. Room marked Dirty."
        : "Reservation cancelled."
    );
    load();
  };

  const handleGenerateInvoice = async (reservationId: string) => {
    const res = await fetch("/api/billing", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ reservationId }),
    });
    const j = await res.json();
    if (!res.ok) {
      if (res.status === 409 && j.invoice?.id) {
        router.push(`/billing?invoice=${j.invoice.id}`);
        return;
      }
      toast.error(j.message ?? "Failed to issue invoice");
      return;
    }
    toast.success(`Invoice ${j.invoiceNumber} issued!`);
    router.push(`/billing?invoice=${j.id}`);
  };

  const handleAddCharge = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!chargeRes) return;
    const res = await fetch(`/api/reservations/${chargeRes.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "ADD_CHARGE",
        serviceItemId: serviceId || undefined,
        description: chargeDesc,
        quantity: chargeQty,
        unitRate: chargeRate,
        gstRatePercent: chargeGst,
      }),
    });
    const j = await res.json();
    if (!res.ok) { toast.error(j.message ?? "Failed to add charge"); return; }
    toast.success(`Added charge: ${chargeDesc}`);
    setChargeRes(null);
    load();
  };

  return (
    <div className="space-y-5 animate-fade-in">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-serif text-2xl text-navy-700">Reservations</h1>
          <p className="text-muted-foreground text-sm">
            Manage bookings, check-ins, stay charges and check-outs
          </p>
        </div>
        <Link
          href="/reservations/new"
          className="bg-navy-700 hover:bg-navy-800 text-white text-sm px-4 py-2 rounded-lg transition-colors"
        >
          + New Reservation
        </Link>
      </div>

      {/* Tabs & search */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex gap-1 bg-muted p-1 rounded-lg w-fit flex-wrap">
          {TABS.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`px-3 py-1.5 text-sm rounded-md transition-colors ${
                tab === t.id ? "bg-white shadow-sm font-medium text-navy-700" : "hover:bg-white/60"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div className="relative w-64">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <input
            type="text"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search ref, guest, room…"
            className="w-full pl-9 pr-3 py-1.5 border rounded-lg text-sm bg-white"
          />
        </div>
      </div>

      {/* Table */}
      <div className="bg-white rounded-2xl border shadow-sm overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-navy-700 text-gold-100">
            <tr>
              {["Booking Ref", "Guest", "Room", "Check-in", "Check-out", "Nights", "Room Total", "Status", "Actions"].map(
                (h) => (
                  <th key={h} className="px-4 py-3 text-left font-medium text-xs uppercase tracking-wide">
                    {h}
                  </th>
                )
              )}
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={9} className="px-4 py-10 text-center text-muted-foreground">
                  Loading reservations…
                </td>
              </tr>
            ) : rows.length === 0 ? (
              <tr>
                <td colSpan={9} className="px-4 py-12 text-center text-muted-foreground">
                  No reservations match your filter.{" "}
                  <Link href="/reservations/new" className="text-navy-700 underline">Create one now</Link>.
                </td>
              </tr>
            ) : (
              rows.map((r) => {
                const extras = (r.charges ?? []).reduce((s: number, c: any) => s + Number(c.amount), 0);
                const estRoom = r.totalNights * Number(r.ratePerNight) + extras;
                return (
                  <tr key={r.id} className="border-b hover:bg-gray-50">
                    <td className="px-4 py-3 font-mono text-xs font-semibold text-navy-700">{r.bookingRef}</td>
                    <td className="px-4 py-3">
                      <div className="font-medium">{r.guest.name}</div>
                      <div className="text-xs text-muted-foreground">{r.guest.mobile}</div>
                    </td>
                    <td className="px-4 py-3">
                      <span className="font-semibold">{r.room.number}</span> · {r.room.roomType.name}
                    </td>
                    <td className="px-4 py-3 text-xs">{new Date(r.checkInDate).toLocaleDateString("en-IN")}</td>
                    <td className="px-4 py-3 text-xs">{new Date(r.checkOutDate).toLocaleDateString("en-IN")}</td>
                    <td className="px-4 py-3">{r.totalNights}</td>
                    <td className="px-4 py-3 font-medium">
                      ₹{estRoom.toLocaleString("en-IN")}
                      {extras > 0 && <span className="block text-[10px] text-muted-foreground">+₹{extras} extras</span>}
                    </td>
                    <td className="px-4 py-3">
                      <span className="px-2 py-0.5 rounded-full text-xs font-medium bg-navy-50 text-navy-700">
                        {r.status.replace("_", " ")}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex flex-wrap gap-2 text-xs">
                        {r.status === "CONFIRMED" && (
                          <button
                            type="button"
                            onClick={() => handleAction(r.id, "CHECK_IN")}
                            className="text-emerald-700 hover:underline flex items-center gap-1 font-medium"
                          >
                            <LogIn size={12} /> Check In
                          </button>
                        )}
                        {r.status === "CHECKED_IN" && (
                          <>
                            <button
                              type="button"
                              onClick={() => {
                                setChargeRes(r);
                                setChargeDesc("");
                                setChargeQty(1);
                                setChargeRate(0);
                                setChargeGst(18);
                                setServiceId("");
                              }}
                              className="text-blue-700 hover:underline flex items-center gap-1"
                            >
                              <PlusCircle size={12} /> Charge
                            </button>
                            <button
                              type="button"
                              onClick={() => handleAction(r.id, "CHECK_OUT")}
                              className="text-amber-700 hover:underline flex items-center gap-1 font-medium"
                            >
                              <LogOut size={12} /> Check Out
                            </button>
                          </>
                        )}
                        {!r.invoice && ["CHECKED_IN", "CHECKED_OUT"].includes(r.status) && (
                          <button
                            type="button"
                            onClick={() => handleGenerateInvoice(r.id)}
                            className="text-navy-700 hover:underline flex items-center gap-1 font-medium"
                          >
                            <Receipt size={12} /> Bill
                          </button>
                        )}
                        {r.invoice && (
                          <Link
                            href={`/billing?invoice=${r.invoice.id}`}
                            className="text-navy-700 hover:underline flex items-center gap-1"
                          >
                            <Receipt size={12} /> {r.invoice.invoiceNumber}
                          </Link>
                        )}
                        {r.status === "CONFIRMED" && (
                          <button
                            type="button"
                            onClick={() => handleAction(r.id, "CANCEL")}
                            className="text-red-600 hover:underline flex items-center gap-1"
                          >
                            <XCircle size={12} /> Cancel
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Add Stay Charge Modal */}
      {chargeRes && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <form onSubmit={handleAddCharge} className="bg-white rounded-2xl shadow-xl max-w-md w-full p-6 space-y-4">
            <div className="flex items-center justify-between border-b pb-3">
              <h3 className="font-serif text-lg text-navy-700 font-bold">
                Add Charge · {chargeRes.bookingRef} (Room {chargeRes.room.number})
              </h3>
              <button type="button" onClick={() => setChargeRes(null)} className="p-1 hover:bg-gray-100 rounded-lg">
                <X size={18} />
              </button>
            </div>

            <div>
              <label className="block text-xs font-medium text-muted-foreground mb-1">Service Preset</label>
              <select
                value={serviceId}
                onChange={(e) => {
                  const id = e.target.value;
                  setServiceId(id);
                  const s = services.find((sv) => sv.id === id);
                  if (s) {
                    setChargeDesc(s.name);
                    setChargeRate(Number(s.defaultRate));
                    setChargeGst(Number(s.gstRatePercent));
                  }
                }}
                className="w-full border rounded-lg px-3 py-2 text-sm bg-white"
              >
                <option value="">Custom charge…</option>
                {services.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name} (₹{Number(s.defaultRate)}, {Number(s.gstRatePercent)}% GST)
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-muted-foreground mb-1">Description *</label>
              <input
                type="text"
                required
                value={chargeDesc}
                onChange={(e) => setChargeDesc(e.target.value)}
                className="w-full border rounded-lg px-3 py-2 text-sm"
                placeholder="e.g. Room Service Dinner"
              />
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-medium text-muted-foreground mb-1">Qty</label>
                <input
                  type="number"
                  min={1}
                  value={chargeQty}
                  onChange={(e) => setChargeQty(Number(e.target.value))}
                  className="w-full border rounded-lg px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-muted-foreground mb-1">Rate (₹)</label>
                <input
                  type="number"
                  min={0}
                  value={chargeRate}
                  onChange={(e) => setChargeRate(Number(e.target.value))}
                  className="w-full border rounded-lg px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-muted-foreground mb-1">GST %</label>
                <input
                  type="number"
                  min={0}
                  max={28}
                  value={chargeGst}
                  onChange={(e) => setChargeGst(Number(e.target.value))}
                  className="w-full border rounded-lg px-3 py-2 text-sm"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setChargeRes(null)} className="px-4 py-2 border rounded-lg text-sm">
                Cancel
              </button>
              <button type="submit" className="px-5 py-2 bg-navy-700 text-white rounded-lg text-sm font-medium">
                Add ₹{(chargeQty * chargeRate).toLocaleString("en-IN")}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

export default function ReservationsPage() {
  return (
    <Suspense fallback={<div className="py-12 text-center text-muted-foreground">Loading reservations…</div>}>
      <ReservationsListContent />
    </Suspense>
  );
}
