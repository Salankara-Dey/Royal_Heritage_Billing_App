"use client";

import { useEffect, useState, useCallback, use } from "react";
import Link from "next/link";
import { ArrowLeft, BedDouble, CalendarPlus, Loader2 } from "lucide-react";
import { toast } from "sonner";

export default function RoomDetailPage({ params }: { params: Promise<{ number: string }> }) {
  const { number } = use(params);
  const [room, setRoom] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [notes, setNotes] = useState("");
  const [status, setStatus] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/rooms/${number}`, { cache: "no-store" });
      if (res.ok) {
        const data = await res.json();
        setRoom(data);
        setStatus(data.status);
        setNotes(data.notes ?? "");
      }
    } finally {
      setLoading(false);
    }
  }, [number]);

  useEffect(() => {
    load();
  }, [load]);

  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch(`/api/rooms/${room.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status, notes, reason: "Manual update from room detail" }),
      });
      if (!res.ok) {
        const j = await res.json();
        toast.error(j.message ?? "Update failed");
        return;
      }
      toast.success(`Room ${room.number} updated`);
      load();
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <div className="py-12 text-center text-muted-foreground">Loading room {number}…</div>;
  if (!room) return <div className="py-12 text-center text-red-600">Room {number} not found.</div>;

  const amenities: string[] = (() => {
    try { return JSON.parse(room.roomType.amenities); } catch { return []; }
  })();

  return (
    <div className="space-y-6 max-w-4xl mx-auto animate-fade-in">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Link href="/rooms" className="p-2 border rounded-lg hover:bg-gray-100">
            <ArrowLeft size={16} />
          </Link>
          <div>
            <h1 className="font-serif text-2xl text-navy-700 flex items-center gap-2">
              <BedDouble size={22} /> Room {room.number} · {room.roomType.name}
            </h1>
            <p className="text-sm text-muted-foreground">
              Floor {room.floor} · Base Tariff ₹{Number(room.roomType.baseRate).toLocaleString("en-IN")}/night · Max {room.roomType.maxOccupancy} guests
            </p>
          </div>
        </div>
        {room.status === "AVAILABLE" && (
          <Link
            href={`/reservations/new?room=${room.id}`}
            className="bg-navy-700 hover:bg-navy-800 text-white text-sm px-4 py-2 rounded-lg flex items-center gap-1.5"
          >
            <CalendarPlus size={14} /> Book Room
          </Link>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <form onSubmit={handleUpdate} className="bg-white rounded-2xl border shadow-sm p-6 space-y-4">
          <h2 className="font-semibold text-navy-700">Room Status &amp; Notes</h2>
          <div>
            <label className="block text-xs font-medium text-muted-foreground mb-1">Current Status</label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value)}
              className="w-full border rounded-lg px-3 py-2 text-sm bg-white"
            >
              {["AVAILABLE", "OCCUPIED", "RESERVED", "DIRTY", "CLEANING", "MAINTENANCE", "OUT_OF_ORDER"].map((s) => (
                <option key={s} value={s}>{s.replace("_", " ")}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-muted-foreground mb-1">Room Notes / Maintenance Reason</label>
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows={3}
              className="w-full border rounded-lg px-3 py-2 text-sm"
              placeholder="Optional notes…"
            />
          </div>
          <button
            type="submit"
            disabled={saving}
            className="bg-navy-700 hover:bg-navy-800 text-white text-sm px-5 py-2 rounded-lg flex items-center gap-2"
          >
            {saving && <Loader2 size={14} className="animate-spin" />}
            Save Status
          </button>
        </form>

        <div className="bg-white rounded-2xl border shadow-sm p-6 space-y-4">
          <h2 className="font-semibold text-navy-700">Amenities &amp; Tariff</h2>
          <div className="flex flex-wrap gap-2">
            {amenities.map((a) => (
              <span key={a} className="px-2.5 py-1 bg-navy-50 text-navy-700 text-xs rounded-full border border-navy-200">
                {a}
              </span>
            ))}
          </div>
          <p className="text-xs text-muted-foreground">
            {room.roomType.description}
          </p>
        </div>
      </div>

      {/* Recent reservations */}
      <div className="bg-white rounded-2xl border shadow-sm overflow-hidden">
        <div className="p-4 border-b font-semibold text-navy-700 text-sm">Recent Stays &amp; Bookings</div>
        <table className="w-full text-sm">
          <thead className="bg-navy-700 text-gold-100 text-xs uppercase">
            <tr>
              <th className="px-4 py-2.5 text-left">Ref</th>
              <th className="px-4 py-2.5 text-left">Guest</th>
              <th className="px-4 py-2.5 text-left">Check-in</th>
              <th className="px-4 py-2.5 text-left">Check-out</th>
              <th className="px-4 py-2.5 text-left">Status</th>
            </tr>
          </thead>
          <tbody>
            {room.reservations.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-4 py-6 text-center text-muted-foreground">No bookings yet for Room {room.number}.</td>
              </tr>
            ) : (
              room.reservations.map((r: any) => (
                <tr key={r.id} className="border-b">
                  <td className="px-4 py-2.5 font-mono text-xs">{r.bookingRef}</td>
                  <td className="px-4 py-2.5">{r.guest.name} ({r.guest.mobile})</td>
                  <td className="px-4 py-2.5">{new Date(r.checkInDate).toLocaleDateString("en-IN")}</td>
                  <td className="px-4 py-2.5">{new Date(r.checkOutDate).toLocaleDateString("en-IN")}</td>
                  <td className="px-4 py-2.5 text-xs font-medium">{r.status}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
