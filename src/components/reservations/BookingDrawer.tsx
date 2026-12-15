"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  X,
  User,
  BedDouble,
  Calendar,
  LogIn,
  LogOut,
  Receipt,
  Plus,
  XCircle,
  Loader2,
  ShieldCheck,
  IndianRupee,
} from "lucide-react";
import { toast } from "sonner";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { downloadInvoicePdf } from "@/lib/pdf/invoice-pdf";

interface BookingDrawerProps {
  reservationId: string | null;
  rooms: Array<{
    id: string;
    number: string;
    floor: number;
    status: string;
    roomType: { name: string; baseRate: number | string };
  }>;
  services: Array<{
    id: string;
    name: string;
    defaultRate: number | string;
    gstRatePercent: number | string;
  }>;
  onClose: () => void;
  onUpdated: () => void;
}

export function BookingDrawer({
  reservationId,
  rooms,
  services,
  onClose,
  onUpdated,
}: BookingDrawerProps) {
  const router = useRouter();
  const [resData, setResData] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [busy, setBusy] = useState(false);

  // Room reassign
  const [targetRoomId, setTargetRoomId] = useState("");

  // Inline incidental charge
  const [showAddCharge, setShowAddCharge] = useState(false);
  const [serviceId, setServiceId] = useState("");
  const [chargeDesc, setChargeDesc] = useState("");
  const [chargeQty, setChargeQty] = useState(1);
  const [chargeRate, setChargeRate] = useState(0);
  const [chargeGst, setChargeGst] = useState(18);

  useEffect(() => {
    if (!reservationId) {
      setResData(null);
      return;
    }
    setLoading(true);
    fetch(`/api/reservations/${reservationId}`, { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        setResData(d);
        if (d?.roomId) setTargetRoomId(d.roomId);
      })
      .finally(() => setLoading(false));
  }, [reservationId]);

  useEffect(() => {
    if (!reservationId) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [reservationId, onClose]);

  if (!reservationId) return null;

  const reloadDrawer = async () => {
    const r = await fetch(`/api/reservations/${reservationId}`, { cache: "no-store" });
    if (r.ok) {
      const d = await r.json();
      setResData(d);
      setTargetRoomId(d.roomId);
    }
    onUpdated();
  };

  const handleLifecycleAction = async (
    action: "CHECK_IN" | "CHECK_OUT" | "CANCEL",
    allowDirtyOverride = false
  ) => {
    setBusy(true);
    try {
      const res = await fetch(`/api/reservations/${reservationId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, allowDirtyOverride }),
      });
      const j = await res.json();
      if (res.status === 409 && action === "CHECK_IN" && !allowDirtyOverride) {
        toast.warning(j.message, {
          action: {
            label: "Check In Anyway",
            onClick: () => handleLifecycleAction("CHECK_IN", true),
          },
        });
        return;
      }
      if (!res.ok) {
        toast.error(j.message ?? "Action failed");
        return;
      }
      toast.success(
        action === "CHECK_IN"
          ? `Checked in ${resData.guest.name} to Room ${resData.room.number}`
          : action === "CHECK_OUT"
          ? `Checked out Room ${resData.room.number}. Room marked Dirty.`
          : `Reservation ${resData.bookingRef} cancelled`
      );
      await reloadDrawer();
    } finally {
      setBusy(false);
    }
  };

  const handleReassignRoom = async () => {
    if (!targetRoomId || targetRoomId === resData?.roomId) return;
    setBusy(true);
    try {
      const res = await fetch(`/api/reservations/${reservationId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "REASSIGN_ROOM", roomId: targetRoomId }),
      });
      const j = await res.json();
      if (!res.ok) {
        toast.error(j.message ?? "Room reassignment failed");
        return;
      }
      toast.success(`Room reassigned to ${j.room?.number}`);
      await reloadDrawer();
    } finally {
      setBusy(false);
    }
  };

  const handleAddCharge = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      const res = await fetch(`/api/reservations/${reservationId}`, {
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
      if (!res.ok) {
        toast.error(j.message ?? "Failed to add incidental");
        return;
      }
      toast.success(`Added ${chargeDesc} to folio`);
      setShowAddCharge(false);
      setChargeDesc("");
      await reloadDrawer();
    } finally {
      setBusy(false);
    }
  };

  const handleIssueInvoice = async () => {
    setBusy(true);
    try {
      const res = await fetch("/api/billing", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reservationId }),
      });
      const j = await res.json();
      if (res.status === 409 && j.invoice?.id) {
        router.push(`/billing?invoice=${j.invoice.id}`);
        return;
      }
      if (!res.ok) {
        toast.error(j.message ?? "Failed to issue invoice");
        return;
      }
      toast.success(`Tax Invoice ${j.invoiceNumber} issued — downloading PDF…`);
      await downloadInvoicePdf(j).catch(() => {});
      onUpdated();
      onClose();
      router.push(`/billing?invoice=${j.id}&autoprint=1`);
    } finally {
      setBusy(false);
    }
  };

  const folio = resData?.folio;

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs" onClick={onClose} />

      <aside
        role="dialog"
        aria-label="Booking & Folio Drawer"
        className="relative z-10 w-full max-w-xl bg-white h-full shadow-2xl border-l border-slate-200 flex flex-col animate-fade-in"
      >
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between bg-slate-50/70">
          <div>
            <div className="flex items-center gap-2">
              <span className="font-mono text-sm font-bold text-navy-800 tabular-nums">
                {resData?.bookingRef ?? "Loading…"}
              </span>
              {resData && <StatusBadge status={resData.status} dot />}
              {resData && <StatusBadge status={resData.source} />}
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              Reservation Folio &amp; Front-Desk Controls
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-slate-200/60 text-slate-500"
            aria-label="Close drawer"
          >
            <X size={18} />
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-6 space-y-5">
          {loading || !resData ? (
            <div className="space-y-4 animate-pulse">
              <div className="h-20 bg-slate-100 rounded-xl" />
              <div className="h-24 bg-slate-100 rounded-xl" />
              <div className="h-44 bg-slate-100 rounded-xl" />
            </div>
          ) : (
            <>
              {/* Guest Summary */}
              <section className="rounded-xl border border-slate-200 p-4 space-y-2">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
                    <User size={13} /> Guest Details
                  </h3>
                  <Link
                    href={`/guests/${resData.guest.id}`}
                    className="text-xs font-medium text-navy-600 hover:underline"
                  >
                    Open Profile →
                  </Link>
                </div>
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-base font-bold text-slate-900">{resData.guest.name}</p>
                    <p className="text-xs text-slate-600 tabular-nums">
                      +91 {resData.guest.mobile} {resData.guest.email ? `· ${resData.guest.email}` : ""}
                    </p>
                  </div>
                  <div className="text-right">
                    {resData.guest.consentGiven ? (
                      <span className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-full">
                        <ShieldCheck size={11} /> DPDP Verified
                      </span>
                    ) : (
                      <StatusBadge status="PENDING" label="ID / Consent Pending" />
                    )}
                    {resData.guest.idType && (
                      <p className="text-[11px] text-slate-500 mt-1 font-mono">
                        {resData.guest.idType} {resData.guest.idNumberMasked ?? ""}
                      </p>
                    )}
                  </div>
                </div>
              </section>

              {/* Stay & Room Reassignment */}
              <section className="rounded-xl border border-slate-200 p-4 space-y-3">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
                  <Calendar size={13} /> Stay &amp; Room Assignment
                </h3>
                <div className="grid grid-cols-3 gap-3 text-xs bg-slate-50 rounded-lg p-3 border border-slate-100">
                  <div>
                    <span className="text-slate-500 block">Check-in</span>
                    <span className="font-semibold text-slate-900 tabular-nums">
                      {new Date(resData.checkInDate).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" })}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-500 block">Check-out</span>
                    <span className="font-semibold text-slate-900 tabular-nums">
                      {new Date(resData.checkOutDate).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" })}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-500 block">Duration</span>
                    <span className="font-semibold text-slate-900 tabular-nums">
                      {resData.totalNights} Night{resData.totalNights > 1 ? "s" : ""} · {resData.numGuests} Guest{resData.numGuests > 1 ? "s" : ""}
                    </span>
                  </div>
                </div>

                {["CONFIRMED", "CHECKED_IN"].includes(resData.status) && (
                  <div className="flex items-end gap-2">
                    <div className="flex-1">
                      <label className="form-label flex items-center gap-1">
                        <BedDouble size={12} /> Assigned Room
                      </label>
                      <select
                        value={targetRoomId}
                        onChange={(e) => setTargetRoomId(e.target.value)}
                        className="form-input"
                      >
                        {rooms.map((rm) => (
                          <option key={rm.id} value={rm.id}>
                            Room {rm.number} · {rm.roomType.name} ({rm.status})
                          </option>
                        ))}
                      </select>
                    </div>
                    <button
                      type="button"
                      disabled={busy || targetRoomId === resData.roomId}
                      onClick={handleReassignRoom}
                      className="btn-secondary py-2 text-xs"
                    >
                      Reassign
                    </button>
                  </div>
                )}
              </section>

              {/* Itemized Guest Folio */}
              <section className="rounded-xl border border-slate-200 overflow-hidden">
                <div className="px-4 py-3 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-700 flex items-center gap-1.5">
                    <IndianRupee size={13} /> Itemized Guest Folio
                  </h3>
                  {resData.status === "CHECKED_IN" && (
                    <button
                      type="button"
                      onClick={() => setShowAddCharge((v) => !v)}
                      className="text-xs font-semibold text-navy-700 hover:underline flex items-center gap-1"
                    >
                      <Plus size={12} /> Add Incidental
                    </button>
                  )}
                </div>

                {showAddCharge && (
                  <form onSubmit={handleAddCharge} className="p-4 bg-slate-50/60 border-b border-slate-200 space-y-2.5 text-xs">
                    <div className="grid grid-cols-2 gap-2">
                      <select
                        value={serviceId}
                        onChange={(e) => {
                          const id = e.target.value;
                          setServiceId(id);
                          const sv = services.find((s) => s.id === id);
                          if (sv) {
                            setChargeDesc(sv.name);
                            setChargeRate(Number(sv.defaultRate));
                            setChargeGst(Number(sv.gstRatePercent));
                          }
                        }}
                        className="form-input text-xs py-1.5"
                      >
                        <option value="">Custom incidental…</option>
                        {services.map((s) => (
                          <option key={s.id} value={s.id}>
                            {s.name} (₹{Number(s.defaultRate)})
                          </option>
                        ))}
                      </select>
                      <input
                        type="text"
                        required
                        value={chargeDesc}
                        onChange={(e) => setChargeDesc(e.target.value)}
                        placeholder="Item description"
                        className="form-input text-xs py-1.5"
                      />
                    </div>
                    <div className="grid grid-cols-4 gap-2 items-center">
                      <input
                        type="number"
                        min={1}
                        value={chargeQty}
                        onChange={(e) => setChargeQty(Number(e.target.value))}
                        className="form-input text-xs py-1.5"
                        placeholder="Qty"
                      />
                      <input
                        type="number"
                        min={0}
                        value={chargeRate}
                        onChange={(e) => setChargeRate(Number(e.target.value))}
                        className="form-input text-xs py-1.5"
                        placeholder="Rate ₹"
                      />
                      <input
                        type="number"
                        min={0}
                        max={28}
                        value={chargeGst}
                        onChange={(e) => setChargeGst(Number(e.target.value))}
                        className="form-input text-xs py-1.5"
                        placeholder="GST %"
                      />
                      <button type="submit" disabled={busy} className="btn-primary py-1.5 text-xs">
                        Post ₹{(chargeQty * chargeRate).toLocaleString("en-IN")}
                      </button>
                    </div>
                  </form>
                )}

                <div className="p-4 space-y-3 text-xs">
                  {/* Room Charges */}
                  <div className="flex justify-between items-center">
                    <div>
                      <p className="font-semibold text-slate-800">
                        Room Accommodation ({resData.room.roomType.name})
                      </p>
                      <p className="text-slate-500 tabular-nums">
                        {resData.totalNights} night{resData.totalNights > 1 ? "s" : ""} × ₹{Number(resData.ratePerNight).toLocaleString("en-IN")}
                      </p>
                    </div>
                    <span className="font-semibold text-slate-900 tabular-nums">
                      ₹{folio?.roomSubtotal.toLocaleString("en-IN", { minimumFractionDigits: 2 })}
                    </span>
                  </div>

                  {/* Incidentals */}
                  {(resData.charges ?? []).length > 0 && (
                    <div className="border-t border-slate-100 pt-2.5 space-y-1.5">
                      <p className="text-[11px] font-semibold uppercase text-slate-400">Incidentals &amp; Services</p>
                      {resData.charges.map((ch: any) => (
                        <div key={ch.id} className="flex justify-between text-slate-700">
                          <span>
                            {ch.description} ({Number(ch.quantity)} × ₹{Number(ch.unitRate).toLocaleString("en-IN")})
                          </span>
                          <span className="tabular-nums font-medium">
                            ₹{Number(ch.amount).toLocaleString("en-IN", { minimumFractionDigits: 2 })}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Taxes */}
                  <div className="border-t border-slate-100 pt-2.5 flex justify-between text-slate-600">
                    <span>GST Taxes (Room + Incidentals)</span>
                    <span className="tabular-nums">
                      ₹{folio?.taxTotal.toLocaleString("en-IN", { minimumFractionDigits: 2 })}
                    </span>
                  </div>

                  {/* Total & Payments */}
                  <div className="border-t border-slate-200 pt-2.5 flex justify-between font-semibold text-slate-900 text-sm">
                    <span>Folio Total</span>
                    <span className="tabular-nums">
                      ₹{folio?.grandTotal.toLocaleString("en-IN", { minimumFractionDigits: 2 })}
                    </span>
                  </div>

                  <div className="flex justify-between text-emerald-700">
                    <span>Payments / Advance Paid</span>
                    <span className="tabular-nums font-medium">
                      - ₹{folio?.paidTotal.toLocaleString("en-IN", { minimumFractionDigits: 2 })}
                    </span>
                  </div>

                  <div
                    className={`rounded-lg p-3 flex justify-between items-center font-bold text-sm ${
                      folio?.balanceDue > 0
                        ? "bg-amber-50 border border-amber-200 text-amber-900"
                        : "bg-emerald-50 border border-emerald-200 text-emerald-800"
                    }`}
                  >
                    <span>Balance Due</span>
                    <span className="tabular-nums text-base">
                      ₹{folio?.balanceDue.toLocaleString("en-IN", { minimumFractionDigits: 2 })}
                    </span>
                  </div>
                </div>
              </section>
            </>
          )}
        </div>

        {/* Sticky Action Bar */}
        {resData && (
          <div className="px-6 py-4 border-t border-slate-200 bg-slate-50 flex flex-wrap items-center justify-between gap-2">
            <div className="flex gap-2">
              {resData.status === "CONFIRMED" && (
                <>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => handleLifecycleAction("CHECK_IN")}
                    className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold px-4 py-2 rounded-lg flex items-center gap-1.5 shadow-sm"
                  >
                    {busy ? <Loader2 size={13} className="animate-spin" /> : <LogIn size={13} />}
                    Check In
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => handleLifecycleAction("CANCEL")}
                    className="border border-rose-200 text-rose-700 hover:bg-rose-50 text-xs font-medium px-3 py-2 rounded-lg flex items-center gap-1"
                  >
                    <XCircle size={13} /> Cancel
                  </button>
                </>
              )}
              {resData.status === "CHECKED_IN" && (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => handleLifecycleAction("CHECK_OUT")}
                  className="bg-amber-600 hover:bg-amber-700 text-white text-xs font-semibold px-4 py-2 rounded-lg flex items-center gap-1.5 shadow-sm"
                >
                  {busy ? <Loader2 size={13} className="animate-spin" /> : <LogOut size={13} />}
                  Check Out
                </button>
              )}
            </div>

            <div className="flex gap-2">
              {resData.invoice ? (
                <Link
                  href={`/billing?invoice=${resData.invoice.id}`}
                  className="btn-primary text-xs"
                >
                  <Receipt size={13} /> {resData.invoice.invoiceNumber}
                </Link>
              ) : (
                ["CHECKED_IN", "CHECKED_OUT"].includes(resData.status) && (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={handleIssueInvoice}
                    className="btn-primary text-xs"
                  >
                    <Receipt size={13} /> Generate Tax Invoice
                  </button>
                )
              )}
            </div>
          </div>
        )}
      </aside>
    </div>
  );
}
