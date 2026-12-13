"use client";

import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import { BedDouble, Info } from "lucide-react";
import { cn } from "@/lib/utils/cn";
import { useRoomFilterStore } from "@/store";
import type { RoomStatus } from "@/types";

interface ApiRoom {
  id: string;
  number: string;
  floor: number;
  status: RoomStatus;
  notes?: string | null;
  roomType: {
    id: string;
    name: string;
    baseRate: string | number;
    gstRatePercent: string | number;
  };
}

const STATUS_BADGE: Record<RoomStatus, string> = {
  AVAILABLE:   "badge-available",
  OCCUPIED:    "badge-occupied",
  RESERVED:    "badge-reserved",
  DIRTY:       "badge-dirty",
  CLEANING:    "badge-cleaning",
  MAINTENANCE: "badge-maintenance",
  OUT_OF_ORDER:"badge-out-of-order",
};

export default function RoomsGrid() {
  const [rooms, setRooms] = useState<ApiRoom[]>([]);
  const [loading, setLoading] = useState(true);
  const { statusFilter, floorFilter, typeFilter } = useRoomFilterStore();

  const fetchRooms = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/rooms", { cache: "no-store" });
      if (res.ok) setRooms(await res.json());
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchRooms();
  }, [fetchRooms]);

  const filtered = rooms.filter((r) => {
    if (statusFilter !== "ALL" && r.status !== statusFilter) return false;
    if (floorFilter !== "ALL" && String(r.floor) !== floorFilter) return false;
    if (typeFilter !== "ALL" && r.roomType.name !== typeFilter) return false;
    return true;
  });

  return (
    <div className="bg-white rounded-2xl border shadow-sm overflow-x-auto">
      <table className="w-full text-sm">
        <thead className="bg-navy-700 text-gold-100">
          <tr>
            {["Room No.", "Floor", "Type", "Rate / Night", "GST %", "Status", "Actions"].map((h) => (
              <th key={h} className="px-4 py-3 text-left text-xs uppercase font-medium tracking-wide">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {loading ? (
            <tr>
              <td colSpan={7} className="px-4 py-10 text-center text-muted-foreground">
                Loading rooms…
              </td>
            </tr>
          ) : filtered.length === 0 ? (
            <tr>
              <td colSpan={7} className="px-4 py-10 text-center text-muted-foreground">
                No rooms match the selected filters.
              </td>
            </tr>
          ) : (
            filtered.map((r) => (
              <tr key={r.id} className="border-b hover:bg-gray-50">
                <td className="px-4 py-3 font-semibold">
                  <span className="flex items-center gap-2">
                    <BedDouble size={14} className="text-muted-foreground" /> {r.number}
                  </span>
                </td>
                <td className="px-4 py-3">Floor {r.floor}</td>
                <td className="px-4 py-3">{r.roomType.name}</td>
                <td className="px-4 py-3">₹{Number(r.roomType.baseRate).toLocaleString("en-IN")}</td>
                <td className="px-4 py-3 text-muted-foreground">{Number(r.roomType.gstRatePercent)}%</td>
                <td className="px-4 py-3">
                  <span className={cn("px-2 py-0.5 rounded-full text-xs font-medium", STATUS_BADGE[r.status])}>
                    {r.status.replace("_", " ")}
                  </span>
                </td>
                <td className="px-4 py-3">
                  <div className="flex gap-3 items-center">
                    {r.status === "AVAILABLE" && (
                      <Link
                        href={`/reservations/new?room=${r.id}`}
                        className="text-xs font-medium text-emerald-600 hover:underline"
                      >
                        Book
                      </Link>
                    )}
                    <Link
                      href={`/rooms/${r.number}`}
                      className="text-xs text-navy-600 hover:underline flex items-center gap-0.5"
                    >
                      <Info size={11} /> Details
                    </Link>
                  </div>
                </td>
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
}
