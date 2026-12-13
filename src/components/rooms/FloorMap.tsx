"use client";

import { useState } from "react";
import { BedDouble, X, CheckCircle2, LogIn, LogOut, Sparkles, Wrench, CalendarPlus } from "lucide-react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { cn } from "@/lib/utils/cn";

export type RoomStatus =
  | "AVAILABLE"
  | "OCCUPIED"
  | "RESERVED"
  | "DIRTY"
  | "CLEANING"
  | "MAINTENANCE"
  | "OUT_OF_ORDER";

export interface FloorMapRoom {
  id: string;
  number: string;
  floor: number;
  status: RoomStatus;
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

const STATUS_STYLE: Record<RoomStatus, string> = {
  AVAILABLE:    "bg-emerald-50  border-emerald-400 text-emerald-700",
  OCCUPIED:     "bg-blue-50     border-blue-400    text-blue-700",
  RESERVED:     "bg-amber-50    border-amber-400   text-amber-700",
  DIRTY:        "bg-orange-50   border-orange-400  text-orange-700",
  CLEANING:     "bg-purple-50   border-purple-400  text-purple-700",
  MAINTENANCE:  "bg-red-50      border-red-400     text-red-700",
  OUT_OF_ORDER: "bg-gray-100    border-gray-400    text-gray-500",
};

const STATUS_LABEL: Record<RoomStatus, string> = {
  AVAILABLE:    "Free",
  OCCUPIED:     "Occupied",
  RESERVED:     "Reserved",
  DIRTY:        "Dirty",
  CLEANING:     "Cleaning",
  MAINTENANCE:  "Maint.",
  OUT_OF_ORDER: "OOO",
};

interface Props {
  rooms: FloorMapRoom[];
  onRefresh?: () => void;
}

export default function FloorMap({ rooms, onRefresh }: Props) {
  const router = useRouter();
  const [selected, setSelected] = useState<FloorMapRoom | null>(null);
  const [busy, setBusy] = useState(false);

  const floors = [1, 2, 3];

  const handleRoomStatus = async (roomId: string, status: RoomStatus) => {
    setBusy(true);
    try {
      const res = await fetch(`/api/rooms/${roomId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      if (!res.ok) {
        const j = await res.json();
        toast.error(j.message ?? "Failed to update room");
        return;
      }
      toast.success(`Room updated to ${status.replace("_", " ")}`);
      setSelected(null);
      onRefresh?.();
    } finally {
      setBusy(false);
    }
  };

  const handleReservationAction = async (reservationId: string, action: "CHECK_IN" | "CHECK_OUT") => {
    setBusy(true);
    try {
      const res = await fetch(`/api/reservations/${reservationId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action }),
      });
      const j = await res.json();
      if (!res.ok) {
        toast.error(j.message ?? "Action failed");
        return;
      }
      toast.success(action === "CHECK_IN" ? "Guest checked in!" : "Guest checked out. Room marked Dirty.");
      setSelected(null);
      onRefresh?.();
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="bg-white rounded-2xl border shadow-sm p-5 space-y-5">
      {/* Legend */}
      <div className="flex flex-wrap gap-3 text-xs">
        {Object.entries(STATUS_LABEL).map(([s, l]) => (
          <div
            key={s}
            className={cn(
              "flex items-center gap-1 px-2 py-0.5 rounded-full border",
              STATUS_STYLE[s as RoomStatus]
            )}
          >
            <span className="w-1.5 h-1.5 rounded-full bg-current opacity-70" />
            {l}
          </div>
        ))}
      </div>

      {/* Floors */}
      {floors.map((floor) => {
        const floorRooms = rooms.filter((r) => r.floor === floor);
        return (
          <div key={floor}>
            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">
              Floor {floor}
            </p>
            <div className="flex gap-3 flex-wrap">
              {floorRooms.map((room) => (
                <button
                  key={room.id}
                  type="button"
                  onClick={() => setSelected(room)}
                  title={`Room ${room.number} · ${room.roomType.name} · ${room.status}`}
                  className={cn(
                    "room-tile w-24 h-24 text-center cursor-pointer transition-transform hover:scale-105",
                    STATUS_STYLE[room.status]
                  )}
                >
                  <BedDouble size={18} className="mx-auto opacity-75" />
                  <span className="text-sm font-bold block">{room.number}</span>
                  <span className="text-[10px] block font-medium">{STATUS_LABEL[room.status]}</span>
                  {room.activeReservation && (
                    <span className="text-[9px] truncate block max-w-full px-1 opacity-80">
                      {room.activeReservation.guestName.split(" ")[0]}
                    </span>
                  )}
                </button>
              ))}
            </div>
          </div>
        );
      })}

      {/* Quick Action Modal */}
      {selected && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-xl max-w-md w-full p-6 space-y-4">
            <div className="flex items-start justify-between border-b pb-3">
              <div>
                <h3 className="font-serif text-lg text-navy-700 font-bold">
                  Room {selected.number} · {selected.roomType.name}
                </h3>
                <p className="text-xs text-muted-foreground">
                  Floor {selected.floor} · ₹{selected.roomType.baseRate.toLocaleString("en-IN")}/night · Status:{" "}
                  <strong>{selected.status.replace("_", " ")}</strong>
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelected(null)}
                className="p-1 hover:bg-gray-100 rounded-lg"
              >
                <X size={18} />
              </button>
            </div>

            {selected.activeReservation && (
              <div className="bg-navy-50 border border-navy-200 rounded-xl p-3 text-xs space-y-1">
                <p className="font-semibold text-navy-700">
                  Active Stay: {selected.activeReservation.bookingRef} ({selected.activeReservation.status})
                </p>
                <p>Guest: <strong>{selected.activeReservation.guestName}</strong> ({selected.activeReservation.guestMobile})</p>
                <p>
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
                  className="col-span-2 flex items-center justify-center gap-2 bg-navy-700 hover:bg-navy-800 text-white py-2.5 rounded-lg font-medium"
                >
                  <CalendarPlus size={14} /> Book Room {selected.number}
                </button>
              )}

              {selected.activeReservation?.status === "CONFIRMED" && (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => handleReservationAction(selected.activeReservation!.id, "CHECK_IN")}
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

              {(selected.status === "DIRTY" || selected.status === "CLEANING" || selected.status === "MAINTENANCE") && (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => handleRoomStatus(selected.id, "AVAILABLE")}
                  className="flex items-center justify-center gap-1.5 bg-emerald-600 hover:bg-emerald-700 text-white py-2 rounded-lg font-medium"
                >
                  <CheckCircle2 size={14} /> Mark Ready
                </button>
              )}

              {selected.status === "AVAILABLE" && (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => handleRoomStatus(selected.id, "DIRTY")}
                  className="flex items-center justify-center gap-1.5 border border-orange-300 text-orange-700 hover:bg-orange-50 py-2 rounded-lg"
                >
                  <Sparkles size={14} /> Mark Dirty
                </button>
              )}

              {selected.status !== "MAINTENANCE" && selected.status !== "OCCUPIED" && (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => handleRoomStatus(selected.id, "MAINTENANCE")}
                  className="flex items-center justify-center gap-1.5 border border-red-300 text-red-700 hover:bg-red-50 py-2 rounded-lg"
                >
                  <Wrench size={14} /> Maintenance
                </button>
              )}

              <button
                type="button"
                onClick={() => router.push(`/rooms/${selected.number}`)}
                className="col-span-2 border text-navy-700 hover:bg-gray-50 py-2 rounded-lg font-medium"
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
