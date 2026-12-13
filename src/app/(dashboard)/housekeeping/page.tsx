"use client";

import { useEffect, useState, useCallback } from "react";
import { CheckSquare, AlertCircle, Clock, Wrench, Plus, X, CheckCircle2 } from "lucide-react";
import { toast } from "sonner";

export default function HousekeepingPage() {
  const [rooms, setRooms] = useState<any[]>([]);
  const [maintenanceLogs, setMaintenanceLogs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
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

  const updateRoomStatus = async (roomId: string, status: string) => {
    const res = await fetch("/api/housekeeping", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ roomId, status }),
    });
    if (!res.ok) {
      toast.error("Failed to update room status");
      return;
    }
    toast.success(`Room updated to ${status}`);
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
    toast.success("Maintenance issue logged");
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
    toast.success(`Room ${log.room?.number} issue resolved & marked Available`);
    load();
  };

  const dirtyCount = rooms.filter((r) => r.status === "DIRTY").length;
  const cleaningCount = rooms.filter((r) => r.status === "CLEANING").length;
  const readyCount = rooms.filter((r) => r.status === "AVAILABLE").length;

  return (
    <div className="space-y-5 animate-fade-in">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="font-serif text-2xl text-navy-700">Housekeeping &amp; Maintenance</h1>
          <p className="text-muted-foreground text-sm">
            Real-time room turnaround across Floors 1–3 and maintenance issue tracking
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setMaintRoomId(rooms[0]?.id ?? "");
            setShowMaintModal(true);
          }}
          className="bg-navy-700 hover:bg-navy-800 text-white text-sm px-4 py-2 rounded-lg flex items-center gap-1.5"
        >
          <Plus size={14} /> Report Maintenance Issue
        </button>
      </div>

      {/* Summary strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="kpi-card border-l-4 border-orange-400">
          <span className="kpi-value text-orange-600">{dirtyCount}</span>
          <span className="kpi-label flex items-center gap-1">
            <AlertCircle size={12} /> Dirty Rooms
          </span>
        </div>
        <div className="kpi-card border-l-4 border-purple-400">
          <span className="kpi-value text-purple-600">{cleaningCount}</span>
          <span className="kpi-label flex items-center gap-1">
            <Clock size={12} /> Cleaning in Progress
          </span>
        </div>
        <div className="kpi-card border-l-4 border-emerald-400">
          <span className="kpi-value text-emerald-600">{readyCount}</span>
          <span className="kpi-label flex items-center gap-1">
            <CheckSquare size={12} /> Ready / Available
          </span>
        </div>
      </div>

      {/* Floor-wise task boards */}
      {loading ? (
        <div className="py-10 text-center text-muted-foreground">Loading rooms…</div>
      ) : (
        [1, 2, 3].map((floor) => {
          const floorRooms = rooms.filter((r) => r.floor === floor);
          return (
            <section key={floor}>
              <h2 className="font-medium text-navy-700 mb-3">
                Floor {floor} – Rooms {floor}01–{floor}05
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
                {floorRooms.map((r) => (
                  <div key={r.id} className="bg-white border rounded-xl p-3.5 flex flex-col gap-2.5 shadow-sm">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-navy-700">{r.number}</span>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[11px] font-medium ${
                          r.status === "AVAILABLE"
                            ? "badge-available"
                            : r.status === "OCCUPIED"
                            ? "badge-occupied"
                            : r.status === "DIRTY"
                            ? "badge-dirty"
                            : r.status === "CLEANING"
                            ? "badge-cleaning"
                            : r.status === "MAINTENANCE"
                            ? "badge-maintenance"
                            : "badge-reserved"
                        }`}
                      >
                        {r.status}
                      </span>
                    </div>
                    <p className="text-xs text-muted-foreground">{r.roomType?.name}</p>
                    <div className="flex flex-col gap-1.5 mt-auto">
                      {r.status === "DIRTY" && (
                        <button
                          type="button"
                          onClick={() => updateRoomStatus(r.id, "CLEANING")}
                          className="text-xs bg-purple-600 text-white rounded-lg py-1.5 hover:bg-purple-700"
                        >
                          Start Cleaning
                        </button>
                      )}
                      {(r.status === "DIRTY" || r.status === "CLEANING") && (
                        <button
                          type="button"
                          onClick={() => updateRoomStatus(r.id, "AVAILABLE")}
                          className="text-xs bg-emerald-600 text-white rounded-lg py-1.5 hover:bg-emerald-700"
                        >
                          Mark Ready
                        </button>
                      )}
                      {r.status === "AVAILABLE" && (
                        <button
                          type="button"
                          onClick={() => updateRoomStatus(r.id, "DIRTY")}
                          className="text-xs bg-navy-700 text-white rounded-lg py-1.5 hover:bg-navy-800"
                        >
                          Mark Dirty
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </section>
          );
        })
      )}

      {/* Maintenance log */}
      <section>
        <h2 className="font-serif text-lg text-navy-700 mb-3 flex items-center gap-2">
          <Wrench size={16} /> Maintenance Issues
        </h2>
        <div className="bg-white rounded-2xl border shadow-sm overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-navy-700 text-gold-100">
              <tr>
                {["Room", "Issue", "Reported By", "Reported At", "Status", "Actions"].map((h) => (
                  <th key={h} className="px-4 py-3 text-left text-xs uppercase font-medium tracking-wide">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {maintenanceLogs.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-10 text-center text-muted-foreground text-sm">
                    No maintenance issues reported.
                  </td>
                </tr>
              ) : (
                maintenanceLogs.map((m) => (
                  <tr key={m.id} className="border-b hover:bg-gray-50">
                    <td className="px-4 py-3 font-semibold">{m.room?.number}</td>
                    <td className="px-4 py-3">{m.issue}</td>
                    <td className="px-4 py-3 text-muted-foreground">{m.reportedBy ?? "Staff"}</td>
                    <td className="px-4 py-3 text-xs">{new Date(m.reportedAt).toLocaleString("en-IN")}</td>
                    <td className="px-4 py-3">
                      <span
                        className={`px-2 py-0.5 rounded-full text-xs font-medium ${
                          m.status === "RESOLVED" ? "badge-available" : "badge-maintenance"
                        }`}
                      >
                        {m.status}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      {m.status !== "RESOLVED" ? (
                        <button
                          type="button"
                          onClick={() => handleResolveMaintenance(m)}
                          className="text-xs text-emerald-700 hover:underline flex items-center gap-1 font-medium"
                        >
                          <CheckCircle2 size={12} /> Resolve &amp; Mark Available
                        </button>
                      ) : (
                        <span className="text-xs text-muted-foreground">Resolved by {m.resolvedBy}</span>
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
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <form onSubmit={handleReportMaintenance} className="bg-white rounded-2xl shadow-xl max-w-md w-full p-6 space-y-4">
            <div className="flex items-center justify-between border-b pb-3">
              <h3 className="font-serif text-lg text-navy-700 font-bold">Report Maintenance Issue</h3>
              <button type="button" onClick={() => setShowMaintModal(false)} className="p-1 hover:bg-gray-100 rounded-lg">
                <X size={18} />
              </button>
            </div>
            <div>
              <label className="block text-xs font-medium text-muted-foreground mb-1">Room *</label>
              <select
                value={maintRoomId}
                onChange={(e) => setMaintRoomId(e.target.value)}
                className="w-full border rounded-lg px-3 py-2 text-sm bg-white"
                required
              >
                {rooms.map((r) => (
                  <option key={r.id} value={r.id}>Room {r.number} ({r.roomType?.name})</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-muted-foreground mb-1">Issue Description *</label>
              <textarea
                rows={3}
                required
                value={maintIssue}
                onChange={(e) => setMaintIssue(e.target.value)}
                placeholder="e.g. AC cooling issue, bathroom tap leaking…"
                className="w-full border rounded-lg px-3 py-2 text-sm"
              />
            </div>
            <label className="flex items-center gap-2 text-xs text-navy-700 cursor-pointer">
              <input
                type="checkbox"
                checked={markMaintStatus}
                onChange={(e) => setMarkMaintStatus(e.target.checked)}
              />
              Set room status to MAINTENANCE immediately
            </label>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setShowMaintModal(false)} className="px-4 py-2 border rounded-lg text-sm">
                Cancel
              </button>
              <button type="submit" className="px-5 py-2 bg-navy-700 text-white rounded-lg text-sm font-medium">
                Submit Issue
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
