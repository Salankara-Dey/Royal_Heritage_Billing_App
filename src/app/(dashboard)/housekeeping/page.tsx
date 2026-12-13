"use client";

import { useEffect, useState, useCallback } from "react";
import {
  CheckSquare,
  AlertCircle,
  Clock,
  Wrench,
  Plus,
  X,
  CheckCircle2,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { toast } from "sonner";
import { StatusBadge } from "@/components/ui/StatusBadge";

export default function HousekeepingPage() {
  const [rooms, setRooms] = useState<any[]>([]);
  const [maintenanceLogs, setMaintenanceLogs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  // Filters
  const [floorFilter, setFloorFilter] = useState<"ALL" | "1" | "2" | "3">("ALL");
  const [cleanFilter, setCleanFilter] = useState<string>("ALL");
  const [occFilter, setOccFilter] = useState<string>("ALL");

  // Maintenance Modal
  const [showMaintModal, setShowMaintModal] = useState(false);
  const [maintRoomId, setMaintRoomId] = useState("");
  const [maintIssue, setMaintIssue] = useState("");
  const [markMaintStatus, setMarkMaintStatus] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/housekeeping", { cache: "no-store" });
      if (res.ok) {
        const d = await res.json();
        setRooms(d.rooms ?? []);
        setMaintenanceLogs(d.maintenanceLogs ?? []);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const updateRoom = async (
    room: any,
    payload: { cleanlinessStatus?: string; status?: string },
    successMsg: string
  ) => {
    const res = await fetch("/api/housekeeping", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ roomId: room.id, ...payload }),
    });
    if (!res.ok) {
      toast.error("Failed to update room status");
      return;
    }
    toast.success(successMsg);
    load();
  };

  const handleReportMaintenance = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!maintRoomId || !maintIssue.trim()) return;
    const res = await fetch("/api/housekeeping", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        type: "MAINTENANCE",
        roomId: maintRoomId,
        issue: maintIssue.trim(),
        markRoomMaintenance: markMaintStatus,
      }),
    });
    if (!res.ok) {
      toast.error("Failed to log maintenance issue");
      return;
    }
    toast.success("Maintenance ticket logged");
    setShowMaintModal(false);
    setMaintIssue("");
    load();
  };

  const handleResolveMaintenance = async (log: any) => {
    const res = await fetch("/api/housekeeping", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        type: "RESOLVE_MAINTENANCE",
        id: log.id,
        markRoomAvailable: true,
      }),
    });
    if (!res.ok) {
      toast.error("Failed to resolve issue");
      return;
    }
    toast.success(`Room ${log.room?.number} restored to Clean & Available`);
    load();
  };

  const filteredRooms = rooms.filter((r) => {
    const clean = r.cleanlinessStatus ?? "CLEAN";
    if (floorFilter !== "ALL" && String(r.floor) !== floorFilter) return false;
    if (cleanFilter !== "ALL" && clean !== cleanFilter) return false;
    if (occFilter !== "ALL" && r.status !== occFilter) return false;
    return true;
  });

  const dirtyCount = rooms.filter((r) => (r.cleanlinessStatus ?? "CLEAN") === "DIRTY").length;
  const cleaningCount = rooms.filter((r) => r.cleanlinessStatus === "CLEANING").length;
  const inspectedCount = rooms.filter((r) => r.cleanlinessStatus === "INSPECTED").length;
  const cleanCount = rooms.filter((r) => (r.cleanlinessStatus ?? "CLEAN") === "CLEAN").length;

  return (
    <div className="space-y-5 animate-fade-in">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="font-serif text-2xl font-bold text-slate-900">
            Housekeeping &amp; Room Status Board
          </h1>
          <p className="text-slate-500 text-sm">
            Track Clean, Dirty, Cleaning, Inspected &amp; Out of Order rooms alongside real-time occupancy
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setMaintRoomId(rooms[0]?.id ?? "");
            setShowMaintModal(true);
          }}
          className="btn-primary text-xs"
        >
          <Plus size={14} /> Report Maintenance
        </button>
      </div>

      {/* Summary KPIs */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <div className="kpi-card border-t-2 border-t-orange-500">
          <span className="kpi-label flex items-center gap-1"><AlertCircle size={12} /> Dirty</span>
          <span className="kpi-value text-orange-700">{dirtyCount}</span>
        </div>
        <div className="kpi-card border-t-2 border-t-violet-500">
          <span className="kpi-label flex items-center gap-1"><Clock size={12} /> Cleaning</span>
          <span className="kpi-value text-violet-700">{cleaningCount}</span>
        </div>
        <div className="kpi-card border-t-2 border-t-emerald-500">
          <span className="kpi-label flex items-center gap-1"><CheckSquare size={12} /> Clean</span>
          <span className="kpi-value text-emerald-700">{cleanCount}</span>
        </div>
        <div className="kpi-card border-t-2 border-t-teal-500">
          <span className="kpi-label flex items-center gap-1"><ShieldCheck size={12} /> Inspected</span>
          <span className="kpi-value text-teal-700">{inspectedCount}</span>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-wrap gap-4 items-end shadow-sm">
        <div>
          <label className="form-label">Floor</label>
          <select
            value={floorFilter}
            onChange={(e) => setFloorFilter(e.target.value as "ALL" | "1" | "2" | "3")}
            className="form-input w-36"
          >
            <option value="ALL">All Floors</option>
            <option value="1">Floor 1</option>
            <option value="2">Floor 2</option>
            <option value="3">Floor 3</option>
          </select>
        </div>

        <div>
          <label className="form-label">Cleanliness Status</label>
          <select
            value={cleanFilter}
            onChange={(e) => setCleanFilter(e.target.value)}
            className="form-input w-44"
          >
            <option value="ALL">All Cleanliness</option>
            <option value="DIRTY">Dirty</option>
            <option value="CLEANING">Cleaning</option>
            <option value="CLEAN">Clean</option>
            <option value="INSPECTED">Inspected</option>
          </select>
        </div>

        <div>
          <label className="form-label">Occupancy</label>
          <select
            value={occFilter}
            onChange={(e) => setOccFilter(e.target.value)}
            className="form-input w-44"
          >
            <option value="ALL">All Occupancy</option>
            <option value="AVAILABLE">Available (Vacant)</option>
            <option value="OCCUPIED">Occupied (Stayover)</option>
            <option value="RESERVED">Reserved</option>
            <option value="OUT_OF_ORDER">Out of Order</option>
          </select>
        </div>

        <button
          type="button"
          onClick={() => {
            setFloorFilter("ALL");
            setCleanFilter("ALL");
            setOccFilter("ALL");
          }}
          className="text-xs font-medium text-slate-500 hover:text-navy-700 underline py-2"
        >
          Reset filters
        </button>
      </div>

      {/* Room Status Grid */}
      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          {Array.from({ length: 10 }).map((_, i) => (
            <div key={i} className="h-36 bg-white border border-slate-200 rounded-xl animate-pulse" />
          ))}
        </div>
      ) : filteredRooms.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-10 text-center text-sm text-slate-500">
          No rooms match the selected housekeeping filters.
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          {filteredRooms.map((r) => {
            const clean = r.cleanlinessStatus ?? "CLEAN";
            const occupant = r.reservations?.[0]?.guest?.name;

            return (
              <div
                key={r.id}
                className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col gap-3 shadow-sm hover:shadow-md transition-shadow"
              >
                <div className="flex items-start justify-between">
                  <div>
                    <span className="text-base font-bold text-slate-900 tabular-nums">
                      Room {r.number}
                    </span>
                    <p className="text-[11px] text-slate-500">
                      Floor {r.floor} · {r.roomType?.name}
                    </p>
                  </div>
                  <StatusBadge status={clean} dot />
                </div>

                <div className="flex items-center justify-between text-[11px] border-t border-slate-100 pt-2">
                  <StatusBadge status={r.status} />
                  {occupant && (
                    <span className="text-slate-500 truncate max-w-[95px]" title={occupant}>
                      {occupant}
                    </span>
                  )}
                </div>

                <div className="grid grid-cols-2 gap-1.5 mt-auto pt-1 text-[11px]">
                  {clean !== "CLEAN" && clean !== "INSPECTED" && (
                    <button
                      type="button"
                      onClick={() =>
                        updateRoom(r, { cleanlinessStatus: "CLEAN" }, `Room ${r.number} marked as Clean`)
                      }
                      className="col-span-2 bg-emerald-600 hover:bg-emerald-700 text-white font-medium py-1.5 rounded-lg"
                    >
                      Mark Clean
                    </button>
                  )}
                  {clean === "CLEAN" && (
                    <button
                      type="button"
                      onClick={() =>
                        updateRoom(r, { cleanlinessStatus: "INSPECTED" }, `Room ${r.number} marked as Inspected`)
                      }
                      className="bg-teal-600 hover:bg-teal-700 text-white font-medium py-1.5 rounded-lg"
                    >
                      Inspect
                    </button>
                  )}
                  {clean === "DIRTY" && (
                    <button
                      type="button"
                      onClick={() =>
                        updateRoom(r, { cleanlinessStatus: "CLEANING" }, `Cleaning started for Room ${r.number}`)
                      }
                      className="col-span-2 bg-violet-600 hover:bg-violet-700 text-white font-medium py-1.5 rounded-lg"
                    >
                      Start Cleaning
                    </button>
                  )}
                  {clean !== "DIRTY" && (
                    <button
                      type="button"
                      onClick={() =>
                        updateRoom(r, { cleanlinessStatus: "DIRTY" }, `Room ${r.number} marked as Dirty`)
                      }
                      className="border border-orange-200 text-orange-700 hover:bg-orange-50 font-medium py-1.5 rounded-lg flex items-center justify-center gap-1"
                    >
                      <Sparkles size={11} /> Dirty
                    </button>
                  )}
                  {r.status === "OUT_OF_ORDER" ? (
                    <button
                      type="button"
                      onClick={() =>
                        updateRoom(r, { status: "AVAILABLE" }, `Room ${r.number} restored to Available`)
                      }
                      className="col-span-2 btn-secondary py-1 text-[11px]"
                    >
                      Restore Available
                    </button>
                  ) : (
                    r.status !== "OCCUPIED" && (
                      <button
                        type="button"
                        onClick={() =>
                          updateRoom(r, { status: "OUT_OF_ORDER" }, `Room ${r.number} set Out of Order`)
                        }
                        className="border border-slate-200 text-slate-600 hover:bg-slate-50 font-medium py-1.5 rounded-lg"
                      >
                        OOO
                      </button>
                    )
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Maintenance log */}
      <section>
        <h2 className="font-serif text-lg font-bold text-slate-900 mb-3 flex items-center gap-2">
          <Wrench size={16} className="text-rose-600" /> Maintenance &amp; Out-of-Order Log
        </h2>
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 text-[11px] uppercase">
              <tr>
                {["Room", "Issue", "Reported By", "Reported At", "Status", "Actions"].map((h) => (
                  <th key={h} className="px-4 py-3 text-left font-semibold tracking-wider">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {maintenanceLogs.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-10 text-center text-slate-500 text-xs">
                    No open maintenance tickets.
                  </td>
                </tr>
              ) : (
                maintenanceLogs.map((m) => (
                  <tr key={m.id} className="hover:bg-slate-50">
                    <td className="px-4 py-3 font-bold tabular-nums">{m.room?.number}</td>
                    <td className="px-4 py-3 text-slate-800">{m.issue}</td>
                    <td className="px-4 py-3 text-slate-500 text-xs">{m.reportedBy ?? "Staff"}</td>
                    <td className="px-4 py-3 text-xs tabular-nums text-slate-500">
                      {new Date(m.reportedAt).toLocaleString("en-IN")}
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge
                        status={m.status === "RESOLVED" ? "CLEAN" : "MAINTENANCE"}
                        label={m.status}
                        dot
                      />
                    </td>
                    <td className="px-4 py-3">
                      {m.status !== "RESOLVED" ? (
                        <button
                          type="button"
                          onClick={() => handleResolveMaintenance(m)}
                          className="text-xs text-emerald-700 hover:underline flex items-center gap-1 font-semibold"
                        >
                          <CheckCircle2 size={13} /> Resolve &amp; Restore
                        </button>
                      ) : (
                        <span className="text-xs text-slate-400">Resolved by {m.resolvedBy}</span>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>

      {showMaintModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <form onSubmit={handleReportMaintenance} className="bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-md w-full p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="font-serif text-lg text-slate-900 font-bold">Report Maintenance Issue</h3>
              <button type="button" onClick={() => setShowMaintModal(false)} className="p-1 hover:bg-slate-100 rounded-lg">
                <X size={18} />
              </button>
            </div>
            <div>
              <label className="form-label">Room *</label>
              <select
                value={maintRoomId}
                onChange={(e) => setMaintRoomId(e.target.value)}
                className="form-input"
                required
              >
                {rooms.map((r) => (
                  <option key={r.id} value={r.id}>Room {r.number} ({r.roomType?.name})</option>
                ))}
              </select>
            </div>
            <div>
              <label className="form-label">Issue Description *</label>
              <textarea
                rows={3}
                required
                value={maintIssue}
                onChange={(e) => setMaintIssue(e.target.value)}
                placeholder="e.g. AC cooling issue, plumbing tap replacement…"
                className="form-input"
              />
            </div>
            <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={markMaintStatus}
                onChange={(e) => setMarkMaintStatus(e.target.checked)}
              />
              Mark room as Out of Order immediately
            </label>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setShowMaintModal(false)} className="btn-secondary text-xs">
                Cancel
              </button>
              <button type="submit" className="btn-primary text-xs">
                Submit Ticket
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
