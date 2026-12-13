"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, Wrench, Loader2 } from "lucide-react";
import { toast } from "sonner";

export default function BlockRoomPage() {
  const router = useRouter();
  const [rooms, setRooms] = useState<any[]>([]);
  const [roomId, setRoomId] = useState("");
  const [status, setStatus] = useState("MAINTENANCE");
  const [reason, setReason] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    fetch("/api/rooms")
      .then((r) => (r.ok ? r.json() : []))
      .then(setRooms);
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!roomId) { toast.error("Select a room"); return; }
    setSaving(true);
    try {
      const res = await fetch(`/api/rooms/${roomId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status, notes: reason, reason }),
      });
      if (!res.ok) {
        const j = await res.json();
        toast.error(j.message ?? "Failed to update room");
        return;
      }
      toast.success("Room block status updated");
      router.push("/rooms");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-lg mx-auto space-y-5 animate-fade-in">
      <div className="flex items-center gap-3">
        <Link href="/rooms" className="p-2 border rounded-lg hover:bg-gray-100">
          <ArrowLeft size={16} />
        </Link>
        <div>
          <h1 className="font-serif text-2xl text-navy-700">Block / Maintenance Room</h1>
          <p className="text-sm text-muted-foreground">Take a room temporarily out of booking inventory</p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="bg-white rounded-2xl border shadow-sm p-6 space-y-4">
        <div>
          <label className="block text-xs font-medium text-muted-foreground mb-1">Room *</label>
          <select
            value={roomId}
            onChange={(e) => setRoomId(e.target.value)}
            className="w-full border rounded-lg px-3 py-2 text-sm bg-white"
            required
          >
            <option value="">Choose room…</option>
            {rooms.map((r) => (
              <option key={r.id} value={r.id}>
                Room {r.number} ({r.roomType.name}) — Currently {r.status}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-xs font-medium text-muted-foreground mb-1">Block Type *</label>
          <select
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            className="w-full border rounded-lg px-3 py-2 text-sm bg-white"
          >
            <option value="MAINTENANCE">Maintenance (Repair Required)</option>
            <option value="OUT_OF_ORDER">Out of Order (Long-term Block)</option>
            <option value="AVAILABLE">Unblock (Mark Available)</option>
          </select>
        </div>

        <div>
          <label className="block text-xs font-medium text-muted-foreground mb-1">Reason / Work Order Notes *</label>
          <textarea
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            rows={3}
            required
            placeholder="e.g. AC servicing, plumbing inspection…"
            className="w-full border rounded-lg px-3 py-2 text-sm"
          />
        </div>

        <div className="flex justify-end gap-2 pt-2">
          <Link href="/rooms" className="px-4 py-2 border rounded-lg text-sm">Cancel</Link>
          <button
            type="submit"
            disabled={saving}
            className="bg-navy-700 hover:bg-navy-800 text-white text-sm px-5 py-2 rounded-lg flex items-center gap-2"
          >
            {saving ? <Loader2 size={14} className="animate-spin" /> : <Wrench size={14} />}
            Apply Status
          </button>
        </div>
      </form>
    </div>
  );
}
