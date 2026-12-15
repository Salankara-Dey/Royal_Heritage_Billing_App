"use client";

import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import { BedDouble, Info } from "lucide-react";
import { useRoomFilterStore } from "@/store";
import { DataTable, DataColumn } from "@/components/ui/DataTable";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { apiFetchJson } from "@/lib/net/api-fetch";
import type { RoomStatus } from "@/types";

export interface ApiRoom {
  id: string;
  number: string;
  floor: number;
  status: RoomStatus;
  cleanlinessStatus?: string;
  notes?: string | null;
  roomType: {
    id: string;
    name: string;
    baseRate: string | number;
    gstRatePercent: string | number;
  };
}

export default function RoomsGrid({ initialRooms }: { initialRooms?: ApiRoom[] }) {
  const [rooms, setRooms] = useState<ApiRoom[]>(initialRooms ?? []);
  const [loading, setLoading] = useState(initialRooms === undefined);
  const { statusFilter, floorFilter, typeFilter } = useRoomFilterStore();

  useEffect(() => {
    if (initialRooms) {
      setRooms(initialRooms);
      setLoading(false);
    }
  }, [initialRooms]);

  const fetchRooms = useCallback(async () => {
    setLoading(true);
    try {
      const { res, data } = await apiFetchJson<ApiRoom[]>("/api/rooms", { cache: "no-store" });
      if (res.ok && Array.isArray(data)) setRooms(data);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (initialRooms === undefined) {
      fetchRooms();
    }
  }, [initialRooms, fetchRooms]);

  const filtered = rooms.filter((r) => {
    if (statusFilter !== "ALL" && r.status !== statusFilter) return false;
    if (floorFilter !== "ALL" && String(r.floor) !== floorFilter) return false;
    if (typeFilter !== "ALL" && r.roomType.name !== typeFilter) return false;
    return true;
  });

  const columns: DataColumn<ApiRoom>[] = [
    {
      key: "number",
      header: "Room No.",
      render: (r) => (
        <span className="font-bold text-slate-900 tabular-nums flex items-center gap-2">
          <BedDouble size={14} className="text-slate-400" /> {r.number}
        </span>
      ),
    },
    {
      key: "floor",
      header: "Floor",
      render: (r) => <span className="text-xs text-slate-600 tabular-nums">Floor {r.floor}</span>,
    },
    {
      key: "type",
      header: "Room Type",
      render: (r) => <span className="font-medium text-slate-800">{r.roomType.name}</span>,
    },
    {
      key: "rate",
      header: "Tariff / Night",
      align: "right",
      render: (r) => (
        <span className="font-semibold text-slate-900">
          ₹{Number(r.roomType.baseRate).toLocaleString("en-IN")}
        </span>
      ),
    },
    {
      key: "gst",
      header: "GST %",
      align: "right",
      render: (r) => <span className="text-slate-500">{Number(r.roomType.gstRatePercent)}%</span>,
    },
    {
      key: "status",
      header: "Status",
      render: (r) => <StatusBadge status={r.status} dot />,
    },
    {
      key: "actions",
      header: "Actions",
      align: "right",
      render: (r) => (
        <div className="flex justify-end gap-3 text-xs">
          {r.status === "AVAILABLE" && (
            <Link href={`/reservations/new?room=${r.id}`} className="font-semibold text-emerald-700 hover:underline">
              Book
            </Link>
          )}
          <Link href={`/rooms/${r.number}`} className="font-semibold text-navy-700 hover:underline inline-flex items-center gap-1">
            <Info size={12} /> Details
          </Link>
        </div>
      ),
    },
  ];

  return (
    <DataTable
      columns={columns}
      data={filtered}
      rowKey={(r) => r.id}
      loading={loading}
      emptyTitle="No rooms match the selected filters"
      emptyDescription="Try clearing the floor, status, or room type filter."
    />
  );
}
