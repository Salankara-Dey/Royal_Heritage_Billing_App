"use client";

import { useState } from "react";

type Status = "ALL"|"AVAILABLE"|"OCCUPIED"|"RESERVED"|"DIRTY"|"CLEANING"|"MAINTENANCE";
type Floor = "ALL"|"1"|"2"|"3";
type RoomType = "ALL"|"Standard"|"Deluxe"|"Suite";

export default function RoomFilters() {
  const [status, setStatus]     = useState<Status>("ALL");
  const [floor, setFloor]       = useState<Floor>("ALL");
  const [type, setType]         = useState<RoomType>("ALL");

  const statuses: Status[] = ["ALL","AVAILABLE","OCCUPIED","RESERVED","DIRTY","CLEANING","MAINTENANCE"];
  const floors:   Floor[]  = ["ALL","1","2","3"];
  const types:    RoomType[]= ["ALL","Standard","Deluxe","Suite"];

  return (
    <div className="flex flex-wrap gap-4 items-end">
      <div>
        <label className="block text-xs font-medium text-muted-foreground mb-1">Status</label>
        <select
          value={status}
          onChange={(e) => setStatus(e.target.value as Status)}
          className="border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-navy-500"
        >
          {statuses.map((s) => <option key={s} value={s}>{s === "ALL" ? "All Statuses" : s.replace("_"," ")}</option>)}
        </select>
      </div>
      <div>
        <label className="block text-xs font-medium text-muted-foreground mb-1">Floor</label>
        <select
          value={floor}
          onChange={(e) => setFloor(e.target.value as Floor)}
          className="border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-navy-500"
        >
          {floors.map((f) => <option key={f} value={f}>{f === "ALL" ? "All Floors" : `Floor ${f}`}</option>)}
        </select>
      </div>
      <div>
        <label className="block text-xs font-medium text-muted-foreground mb-1">Room Type</label>
        <select
          value={type}
          onChange={(e) => setType(e.target.value as RoomType)}
          className="border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-navy-500"
        >
          {types.map((t) => <option key={t} value={t}>{t === "ALL" ? "All Types" : t}</option>)}
        </select>
      </div>
      <button
        onClick={() => { setStatus("ALL"); setFloor("ALL"); setType("ALL"); }}
        className="text-xs text-muted-foreground hover:text-navy-700 underline"
      >
        Clear filters
      </button>
    </div>
  );
}
