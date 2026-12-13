"use client";

import { useRoomFilterStore } from "@/store";
import type { RoomStatus } from "@/types";

export default function RoomFilters() {
  const {
    statusFilter,
    floorFilter,
    typeFilter,
    setStatusFilter,
    setFloorFilter,
    setTypeFilter,
    resetFilters,
  } = useRoomFilterStore();

  const statuses: (RoomStatus | "ALL")[] = [
    "ALL",
    "AVAILABLE",
    "OCCUPIED",
    "RESERVED",
    "DIRTY",
    "CLEANING",
    "MAINTENANCE",
    "OUT_OF_ORDER",
  ];
  const floors: ("ALL" | "1" | "2" | "3")[] = ["ALL", "1", "2", "3"];
  const types = ["ALL", "Standard Room", "Deluxe Room", "Suite"];

  return (
    <div className="flex flex-wrap gap-4 items-end">
      <div>
        <label className="block text-xs font-medium text-muted-foreground mb-1">Status</label>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as RoomStatus | "ALL")}
          className="border rounded-lg px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-navy-500"
        >
          {statuses.map((s) => (
            <option key={s} value={s}>
              {s === "ALL" ? "All Statuses" : s.replace("_", " ")}
            </option>
          ))}
        </select>
      </div>
      <div>
        <label className="block text-xs font-medium text-muted-foreground mb-1">Floor</label>
        <select
          value={floorFilter}
          onChange={(e) => setFloorFilter(e.target.value as "ALL" | "1" | "2" | "3")}
          className="border rounded-lg px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-navy-500"
        >
          {floors.map((f) => (
            <option key={f} value={f}>
              {f === "ALL" ? "All Floors" : `Floor ${f}`}
            </option>
          ))}
        </select>
      </div>
      <div>
        <label className="block text-xs font-medium text-muted-foreground mb-1">Room Type</label>
        <select
          value={typeFilter}
          onChange={(e) => setTypeFilter(e.target.value)}
          className="border rounded-lg px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-navy-500"
        >
          {types.map((t) => (
            <option key={t} value={t}>
              {t === "ALL" ? "All Types" : t}
            </option>
          ))}
        </select>
      </div>
      <button
        type="button"
        onClick={resetFilters}
        className="text-xs text-muted-foreground hover:text-navy-700 underline py-2"
      >
        Clear filters
      </button>
    </div>
  );
}
