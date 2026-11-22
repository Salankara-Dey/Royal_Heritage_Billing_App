"use client";

import { BedDouble, Info } from "lucide-react";
import { cn } from "@/lib/utils/cn";

// Re-use from FloorMap – in a real app this would be a shared type/constant
type RoomStatus = "AVAILABLE"|"OCCUPIED"|"RESERVED"|"DIRTY"|"CLEANING"|"MAINTENANCE"|"OUT_OF_ORDER";

const STATUS_BADGE: Record<RoomStatus, string> = {
  AVAILABLE:   "badge-available",
  OCCUPIED:    "badge-occupied",
  RESERVED:    "badge-reserved",
  DIRTY:       "badge-dirty",
  CLEANING:    "badge-cleaning",
  MAINTENANCE: "badge-maintenance",
  OUT_OF_ORDER:"badge-out-of-order",
};

const ROOMS = [
  { number:"101", floor:1, type:"Standard", rate:1800, status:"AVAILABLE"   as RoomStatus },
  { number:"102", floor:1, type:"Standard", rate:1800, status:"OCCUPIED"    as RoomStatus },
  { number:"103", floor:1, type:"Deluxe",   rate:2800, status:"DIRTY"       as RoomStatus },
  { number:"104", floor:1, type:"Standard", rate:1800, status:"AVAILABLE"   as RoomStatus },
  { number:"105", floor:1, type:"Deluxe",   rate:2800, status:"RESERVED"    as RoomStatus },
  { number:"201", floor:2, type:"Standard", rate:1800, status:"AVAILABLE"   as RoomStatus },
  { number:"202", floor:2, type:"Standard", rate:1800, status:"AVAILABLE"   as RoomStatus },
  { number:"203", floor:2, type:"Deluxe",   rate:2800, status:"MAINTENANCE" as RoomStatus },
  { number:"204", floor:2, type:"Deluxe",   rate:2800, status:"AVAILABLE"   as RoomStatus },
  { number:"205", floor:2, type:"Deluxe",   rate:2800, status:"OCCUPIED"    as RoomStatus },
  { number:"301", floor:3, type:"Suite",    rate:4500, status:"AVAILABLE"   as RoomStatus },
  { number:"302", floor:3, type:"Deluxe",   rate:2800, status:"AVAILABLE"   as RoomStatus },
  { number:"303", floor:3, type:"Deluxe",   rate:2800, status:"CLEANING"    as RoomStatus },
  { number:"304", floor:3, type:"Suite",    rate:4500, status:"AVAILABLE"   as RoomStatus },
  { number:"305", floor:3, type:"Suite",    rate:4500, status:"RESERVED"    as RoomStatus },
];

export default function RoomsGrid() {
  return (
    <div className="bg-white rounded-2xl border shadow-sm overflow-hidden">
      <table className="w-full text-sm">
        <thead className="bg-navy-700 text-gold-100">
          <tr>
            {["Room No.", "Floor", "Type", "Rate / Night", "Status", "Actions"].map((h) => (
              <th key={h} className="px-4 py-3 text-left text-xs uppercase font-medium tracking-wide">{h}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {ROOMS.map((r) => (
            <tr key={r.number} className="border-b hover:bg-gray-50">
              <td className="px-4 py-3 font-semibold flex items-center gap-2">
                <BedDouble size={14} className="text-muted-foreground" /> {r.number}
              </td>
              <td className="px-4 py-3">{r.floor}</td>
              <td className="px-4 py-3">{r.type}</td>
              <td className="px-4 py-3">₹{r.rate.toLocaleString("en-IN")}</td>
              <td className="px-4 py-3">
                <span className={cn("px-2 py-0.5 rounded-full text-xs font-medium", STATUS_BADGE[r.status])}>
                  {r.status.replace("_", " ")}
                </span>
              </td>
              <td className="px-4 py-3">
                <div className="flex gap-2">
                  {r.status === "AVAILABLE" && (
                    <a href={`/reservations/new?room=${r.number}`} className="text-xs text-emerald-600 hover:underline">
                      Book
                    </a>
                  )}
                  <a href={`/rooms/${r.number}`} className="text-xs text-navy-600 hover:underline flex items-center gap-0.5">
                    <Info size={11} /> Details
                  </a>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
