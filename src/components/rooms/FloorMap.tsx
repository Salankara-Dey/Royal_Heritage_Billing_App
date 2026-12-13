"use client";

import { useState } from "react";
import {
  BedDouble,
  X,
  CheckCircle2,
  LogIn,
  LogOut,
  Sparkles,
  Wrench,
  CalendarPlus,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { cn } from "@/lib/utils/cn";
import { StatusBadge } from "@/components/ui/StatusBadge";

export type RoomStatus =
  | "AVAILABLE"
  | "OCCUPIED"
  | "RESERVED"
  | "DIRTY"
  | "CLEANING"
  | "MAINTENANCE"
  | "OUT_OF_ORDER";

export type CleanlinessStatus = "CLEAN" | "DIRTY" | "CLEANING" | "INSPECTED";

export interface FloorMapRoom {
  id: string;
  number: string;
  floor: number;
  status: RoomStatus;
  cleanlinessStatus?: CleanlinessStatus;
  notes?: string | null;
  roomType: {
    name: string;
    baseRate: number;
  };
  activeReservation?: {
    id: string;
    bookingRef: string;
    status: string;
    guestName: string;
    guestMobile: string;
    checkInDate: string;
    checkOutDate: string;
  } | null;
}

const OCCUPANCY_STYLE: Record<RoomStatus, string> = {
  AVAILABLE:    "bg-emerald-50/70 border-emerald-200 text-emerald-900 hover:border-emerald-400",
  OCCUPIED:     "bg-blue-50/70    border-blue-200    text-blue-900    hover:border-blue-400",
  RESERVED:     "bg-amber-50/70   border-amber-200   text-amber-900   hover:border-amber-400",
  DIRTY:        "bg-orange-50/70  border-orange-200  text-orange-900  hover:border-orange-400",
  CLEANING:     "bg-violet-50/70  border-violet-200  text-violet-900  hover:border-violet-400",
  MAINTENANCE:  "bg-rose-50/70    border-rose-200    text-rose-900    hover:border-rose-400",
  OUT_OF_ORDER: "bg-slate-100     border-slate-300   text-slate-600   hover:border-slate-400",
};

const CLEAN_DOT: Record<CleanlinessStatus, string> = {
  CLEAN:     "bg-emerald-500",
  DIRTY:     "bg-orange-500",
  CLEANING:  "bg-violet-500",
  INSPECTED: "bg-teal-500",
};

interface Props {
  rooms: FloorMapRoom[];
  onRefresh?: () => void;
}

export default function FloorMap({ rooms, onRefresh }: Props) {
  const router = useRouter();
  const [selected, setSelected] = useState<FloorMapRoom | null>(null);
  const [busy, setBusy] = useState(false);

  const floors = [3, 2, 1];

  const handleRoomPatch = async (
    roomId: string,
    payload: { status?: RoomStatus; cleanlinessStatus?: CleanlinessStatus },
    message: string
  ) => {
    setBusy(true);
    try {
      const res = await fetch(`/api/rooms/${roomId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (!res.ok) {
        const j = await res.json();
        toast.error(j.message ?? "Failed to update room");
        return;
      }
      toast.success(message);
      setSelected(null);
      onRefresh?.();
    } finally {
      setBusy(false);
    }
  };

  const handleReservationAction = async (
    reservationId: string,
    action: "CHECK_IN" | "CHECK_OUT",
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
        toast.error(j.message);
        return;
      }
      if (!res.ok) {
        toast.error(j.message ?? "Action failed");
        return;
      }
      toast.success(
        action === "CHECK_IN"
          ? "Guest checked in"
          : "Guest checked out. Room marked Dirty."
      );
      setSelected(null);
      onRefresh?.();
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5 space-y-5">
      {/* Legend */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3">
        <div className="flex flex-wrap gap-2 text-xs">
          <StatusBadge status="AVAILABLE" dot />
          <StatusBadge status="OCCUPIED" dot />
          <StatusBadge status="RESERVED" dot />
          <StatusBadge status="MAINTENANCE" dot />
          <StatusBadge status="OUT_OF_ORDER" dot />
        </div>
        <div className="flex flex-wrap gap-3 text-[11px] text-slate-500">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-emerald-500" /> Clean
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-orange-500" /> Dirty
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-violet-500" /> Cleaning
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-teal-500" /> Inspected
          </span>
        </div>
      </div>

      {/* Floors */}
      <div className="space-y-4">
        {floors.map((floor) => {
          const floorRooms = rooms.filter((r) => r.floor === floor);
          return (
            <div key={floor} className="space-y-2">
              <p className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
                Floor {floor} · Rooms {floor}01–{floor}05
              </p>
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3">
                {floorRooms.map((room) => {
                  const clean: CleanlinessStatus = room.cleanlinessStatus ?? "CLEAN";
                  return (
                    <button
                      key={room.id}
                      type="button"
                      onClick={() => setSelected(room)}
                      className={cn(
                        "room-tile text-left items-stretch relative",
                        OCCUPANCY_STYLE[room.status]
                      )}
                    >
                      <div className="flex items-center justify-between w-full">
                        <span className="text-sm font-bold tabular-nums">{room.number}</span>
                        <span
                          title={`Cleanliness: ${clean}`}
                          className={cn("w-2.5 h-2.5 rounded-full ring-2 ring-white", CLEAN_DOT[clean])}
                        />
                      </div>

                      <div className="text-[11px] opacity-75 truncate">{room.roomType.name}</div>

                      <div className="flex items-center justify-between pt-1 mt-auto border-t border-black/5">
                        <span className="text-[10px] font-semibold uppercase tracking-wide">
                          {room.activeReservation
                            ? room.activeReservation.guestName.split(" ")[0]
                            : room.status.replace(/_/g, " ")}
                        </span>
                        <span className="text-[10px] tabular-nums opacity-70">
                          ₹{room.roomType.baseRate.toLocaleString("en-IN")}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>

      {/* Quick Action Modal */}
      {selected && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-md w-full p-6 space-y-4">
            <div className="flex items-start justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="font-serif text-lg text-slate-900 font-bold flex items-center gap-2">
                  <BedDouble size={18} className="text-navy-700" />
                  <span className="tabular-nums">Room {selected.number}</span> · {selected.roomType.name}
                </h3>
                <div className="flex items-center gap-2 mt-1.5">
                  <StatusBadge status={selected.status} dot />
                  <StatusBadge status={selected.cleanlinessStatus ?? "CLEAN"} dot />
                  <span className="text-xs text-slate-500 tabular-nums">
                    ₹{selected.roomType.baseRate.toLocaleString("en-IN")}/night
                  </span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelected(null)}
                className="p-1.5 hover:bg-slate-100 rounded-lg text-slate-500"
              >
                <X size={18} />
              </button>
            </div>

            {selected.activeReservation && (
              <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 text-xs space-y-1">
                <div className="flex items-center justify-between">
                  <span className="font-mono font-semibold text-navy-700">
                    {selected.activeReservation.bookingRef}
                  </span>
                  <StatusBadge status={selected.activeReservation.status} />
                </div>
                <p className="text-slate-800 font-medium">
                  {selected.activeReservation.guestName} ·{" "}
                  <span className="tabular-nums">{selected.activeReservation.guestMobile}</span>
                </p>
                <p className="text-slate-500 tabular-nums">
                  {new Date(selected.activeReservation.checkInDate).toLocaleDateString("en-IN")} →{" "}
                  {new Date(selected.activeReservation.checkOutDate).toLocaleDateString("en-IN")}
                </p>
              </div>
            )}

            <div className="grid grid-cols-2 gap-2 text-xs">
              {selected.status === "AVAILABLE" && (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => router.push(`/reservations/new?room=${selected.id}`)}
                  className="col-span-2 btn-primary py-2.5"
                >
                  <CalendarPlus size={14} /> Book Room {selected.number}
                </button>
              )}

              {selected.activeReservation?.status === "CONFIRMED" && (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => handleReservationAction(selected.activeReservation!.id, "CHECK_IN", true)}
                  className="col-span-2 flex items-center justify-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white py-2.5 rounded-lg font-medium"
                >
                  <LogIn size={14} /> Express Check-In
                </button>
              )}

              {selected.activeReservation?.status === "CHECKED_IN" && (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => handleReservationAction(selected.activeReservation!.id, "CHECK_OUT")}
                  className="col-span-2 flex items-center justify-center gap-2 bg-amber-600 hover:bg-amber-700 text-white py-2.5 rounded-lg font-medium"
                >
                  <LogOut size={14} /> Express Check-Out
                </button>
              )}

              <button
                type="button"
                disabled={busy}
                onClick={() =>
                  handleRoomPatch(
                    selected.id,
                    { cleanlinessStatus: "CLEAN" },
                    `Room ${selected.number} marked as Clean`
                  )
                }
                className="flex items-center justify-center gap-1.5 border border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 py-2 rounded-lg font-medium"
              >
                <CheckCircle2 size={14} /> Mark Clean
              </button>

              <button
                type="button"
                disabled={busy}
                onClick={() =>
                  handleRoomPatch(
                    selected.id,
                    { cleanlinessStatus: "DIRTY" },
                    `Room ${selected.number} marked as Dirty`
                  )
                }
                className="flex items-center justify-center gap-1.5 border border-orange-200 bg-orange-50 text-orange-700 hover:bg-orange-100 py-2 rounded-lg font-medium"
              >
                <Sparkles size={14} /> Mark Dirty
              </button>

              {selected.status !== "OUT_OF_ORDER" && selected.status !== "OCCUPIED" && (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() =>
                    handleRoomPatch(
                      selected.id,
                      { status: "OUT_OF_ORDER" },
                      `Room ${selected.number} marked Out of Order`
                    )
                  }
                  className="col-span-2 flex items-center justify-center gap-1.5 border border-rose-200 text-rose-700 hover:bg-rose-50 py-2 rounded-lg font-medium"
                >
                  <Wrench size={14} /> Mark Out of Order
                </button>
              )}

              {selected.status === "OUT_OF_ORDER" && (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() =>
                    handleRoomPatch(
                      selected.id,
                      { status: "AVAILABLE" },
                      `Room ${selected.number} restored to Available`
                    )
                  }
                  className="col-span-2 btn-secondary"
                >
                  Restore to Available
                </button>
              )}

              <button
                type="button"
                onClick={() => router.push(`/rooms/${selected.number}`)}
                className="col-span-2 btn-secondary"
              >
                Open Room Details →
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
