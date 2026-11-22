"use client";

import { BedDouble } from "lucide-react";
import { cn } from "@/lib/utils/cn";

type RoomStatus =
  | "AVAILABLE"
  | "OCCUPIED"
  | "RESERVED"
  | "DIRTY"
  | "CLEANING"
  | "MAINTENANCE"
  | "OUT_OF_ORDER";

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

// Mock room data – replace with DB fetch
const ROOMS: { number: string; floor: number; type: string; status: RoomStatus }[] = [
  // Floor 1
  { number: "101", floor: 1, type: "Standard",  status: "AVAILABLE" },
  { number: "102", floor: 1, type: "Standard",  status: "OCCUPIED" },
  { number: "103", floor: 1, type: "Deluxe",    status: "DIRTY" },
  { number: "104", floor: 1, type: "Standard",  status: "AVAILABLE" },
  { number: "105", floor: 1, type: "Deluxe",    status: "RESERVED" },
  // Floor 2
  { number: "201", floor: 2, type: "Standard",  status: "AVAILABLE" },
  { number: "202", floor: 2, type: "Standard",  status: "AVAILABLE" },
  { number: "203", floor: 2, type: "Deluxe",    status: "MAINTENANCE" },
  { number: "204", floor: 2, type: "Deluxe",    status: "AVAILABLE" },
  { number: "205", floor: 2, type: "Deluxe",    status: "OCCUPIED" },
  // Floor 3
  { number: "301", floor: 3, type: "Suite",     status: "AVAILABLE" },
  { number: "302", floor: 3, type: "Deluxe",    status: "AVAILABLE" },
  { number: "303", floor: 3, type: "Deluxe",    status: "CLEANING" },
  { number: "304", floor: 3, type: "Suite",     status: "AVAILABLE" },
  { number: "305", floor: 3, type: "Suite",     status: "RESERVED" },
];

export default function FloorMap() {
  const floors = [1, 2, 3];

  return (
    <div className="bg-white rounded-2xl border shadow-sm p-5 space-y-5">
      {/* Legend */}
      <div className="flex flex-wrap gap-3 text-xs">
        {Object.entries(STATUS_LABEL).map(([s, l]) => (
          <div key={s} className={cn("flex items-center gap-1 px-2 py-0.5 rounded-full border", STATUS_STYLE[s as RoomStatus])}>
            <span className="w-1.5 h-1.5 rounded-full bg-current opacity-70" />
            {l}
          </div>
        ))}
      </div>

      {/* Floors */}
      {floors.map((floor) => {
        const floorRooms = ROOMS.filter((r) => r.floor === floor);
        return (
          <div key={floor}>
            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">
              Floor {floor}
            </p>
            <div className="flex gap-3 flex-wrap">
              {floorRooms.map((room) => (
                <button
                  key={room.number}
                  title={`Room ${room.number} · ${room.type} · ${room.status}`}
                  className={cn(
                    "room-tile w-20 h-20 text-center",
                    STATUS_STYLE[room.status]
                  )}
                >
                  <BedDouble size={18} className="mx-auto opacity-70" />
                  <span className="text-sm font-bold">{room.number}</span>
                  <span className="text-[10px]">{STATUS_LABEL[room.status]}</span>
                </button>
              ))}
            </div>
          </div>
        );
      })}
    </div>
  );
}
