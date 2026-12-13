"use client";

import { useState, useMemo } from "react";
import { useRouter } from "next/navigation";
import { addDays, format, startOfDay, differenceInCalendarDays, isSameDay } from "date-fns";
import { ChevronLeft, ChevronRight, Calendar as CalIcon, BedDouble } from "lucide-react";
import { cn } from "@/lib/utils/cn";
import { formatChannelLabel } from "@/components/ui/StatusBadge";

interface TapeChartProps {
  rooms: Array<{
    id: string;
    number: string;
    floor: number;
    status: string;
    cleanlinessStatus?: string;
    roomType: { name: string; baseRate: number | string };
  }>;
  reservations: Array<{
    id: string;
    bookingRef: string;
    roomId: string;
    checkInDate: string;
    checkOutDate: string;
    status: string;
    source: string;
    guest: { name: string; mobile: string };
    folio?: { balanceDue: number; grandTotal: number };
  }>;
  onSelectReservation: (id: string) => void;
}

const DAYS_VISIBLE = 14;

const BAR_STYLE: Record<string, string> = {
  CONFIRMED:   "bg-amber-500/95 hover:bg-amber-600 text-white border-amber-600",
  PENDING:     "bg-amber-400/95 hover:bg-amber-500 text-slate-900 border-amber-500",
  CHECKED_IN:  "bg-navy-700/95 hover:bg-navy-800 text-white border-navy-900",
  CHECKED_OUT: "bg-slate-500/85 hover:bg-slate-600 text-white border-slate-600",
};

export function TapeChart({
  rooms,
  reservations,
  onSelectReservation,
}: TapeChartProps) {
  const router = useRouter();
  const [startDate, setStartDate] = useState<Date>(() => addDays(startOfDay(new Date()), -2));

  const dates = useMemo(
    () => Array.from({ length: DAYS_VISIBLE }, (_, i) => addDays(startDate, i)),
    [startDate]
  );

  const endDate = dates[dates.length - 1]!;
  const today = startOfDay(new Date());
  const floors = [3, 2, 1];

  const activeBookings = reservations.filter(
    (r) => !["CANCELLED", "NO_SHOW"].includes(r.status)
  );

  return (
    <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
      {/* Toolbar */}
      <div className="px-4 py-3 border-b border-slate-200 bg-slate-50/70 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setStartDate((d) => addDays(d, -7))}
            className="btn-secondary px-2.5 py-1.5 text-xs"
            aria-label="Previous 7 days"
          >
            <ChevronLeft size={14} />
          </button>
          <button
            type="button"
            onClick={() => setStartDate(addDays(startOfDay(new Date()), -2))}
            className="btn-secondary px-3 py-1.5 text-xs"
          >
            <CalIcon size={13} /> Today
          </button>
          <button
            type="button"
            onClick={() => setStartDate((d) => addDays(d, 7))}
            className="btn-secondary px-2.5 py-1.5 text-xs"
            aria-label="Next 7 days"
          >
            <ChevronRight size={14} />
          </button>
          <span className="text-xs font-semibold text-slate-700 ml-2 tabular-nums">
            {format(startDate, "dd MMM yyyy")} – {format(endDate, "dd MMM yyyy")}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-3 text-[11px] font-medium">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-xs bg-amber-500" /> Confirmed
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-xs bg-navy-700" /> Checked In
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-xs bg-slate-500" /> Checked Out
          </span>
        </div>
      </div>

      {/* Scrollable Tape Grid */}
      <div className="overflow-x-auto">
        <div className="min-w-[980px]">
          {/* Date Header */}
          <div className="grid grid-cols-[190px_repeat(14,minmax(56px,1fr))] border-b border-slate-200 bg-slate-50 sticky top-0 z-20">
            <div className="px-4 py-2.5 text-[11px] font-semibold uppercase tracking-wider text-slate-500 border-r border-slate-200 sticky left-0 bg-slate-50 z-30">
              Room / Floor
            </div>
            {dates.map((d) => {
              const isToday = isSameDay(d, today);
              return (
                <div
                  key={d.toISOString()}
                  className={cn(
                    "py-2 text-center border-r border-slate-100 last:border-r-0",
                    isToday && "bg-navy-50/70"
                  )}
                >
                  <div className={cn("text-[10px] uppercase font-semibold", isToday ? "text-navy-700" : "text-slate-400")}>
                    {format(d, "EEE")}
                  </div>
                  <div className={cn("text-xs font-bold tabular-nums", isToday ? "text-navy-800" : "text-slate-700")}>
                    {format(d, "dd MMM")}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Floor Groups & Room Rows */}
          {floors.map((floor) => {
            const floorRooms = rooms.filter((r) => r.floor === floor);
            return (
              <div key={floor}>
                <div className="px-4 py-1.5 bg-slate-100/80 border-b border-slate-200 text-[10px] font-bold uppercase tracking-wider text-slate-500">
                  Floor {floor}
                </div>

                {floorRooms.map((room) => {
                  const roomBookings = activeBookings.filter((b) => b.roomId === room.id);

                  return (
                    <div
                      key={room.id}
                      className="grid grid-cols-[190px_repeat(14,minmax(56px,1fr))] border-b border-slate-100 relative h-14 hover:bg-slate-50/50"
                    >
                      {/* Room Label */}
                      <div className="px-4 flex items-center justify-between border-r border-slate-200 sticky left-0 bg-white z-10">
                        <div>
                          <div className="text-xs font-bold text-slate-900 tabular-nums flex items-center gap-1.5">
                            <BedDouble size={13} className="text-slate-400" /> {room.number}
                          </div>
                          <div className="text-[10px] text-slate-500">{room.roomType.name}</div>
                        </div>
                        <span
                          title={`Cleanliness: ${room.cleanlinessStatus ?? "CLEAN"}`}
                          className={cn(
                            "w-2 h-2 rounded-full",
                            room.cleanlinessStatus === "DIRTY"
                              ? "bg-orange-500"
                              : room.cleanlinessStatus === "CLEANING"
                              ? "bg-violet-500"
                              : "bg-emerald-500"
                          )}
                        />
                      </div>

                      {/* Day Cells */}
                      {dates.map((d) => {
                        const isToday = isSameDay(d, today);
                        return (
                          <button
                            key={d.toISOString()}
                            type="button"
                            title={`Book Room ${room.number} from ${format(d, "dd MMM")}`}
                            onClick={() =>
                              router.push(
                                `/reservations/new?room=${room.id}&checkIn=${format(d, "yyyy-MM-dd")}`
                              )
                            }
                            className={cn(
                              "border-r border-slate-100 last:border-r-0 h-full hover:bg-navy-50/40 transition-colors",
                              isToday && "bg-navy-50/25"
                            )}
                          />
                        );
                      })}

                      {/* Overlay Booking Bars */}
                      {roomBookings.map((b) => {
                        const checkIn = startOfDay(new Date(b.checkInDate));
                        const checkOut = startOfDay(new Date(b.checkOutDate));
                        const rawStart = differenceInCalendarDays(checkIn, startDate);
                        const rawEnd = differenceInCalendarDays(checkOut, startDate);

                        // Skip completely outside current 14-day window
                        if (rawEnd <= 0 || rawStart >= DAYS_VISIBLE) return null;

                        const clampedStart = Math.max(0, rawStart);
                        const clampedEnd = Math.min(DAYS_VISIBLE, rawEnd);
                        const spanCols = Math.max(1, clampedEnd - clampedStart);

                        const leftPct = (clampedStart / DAYS_VISIBLE) * 100;
                        const widthPct = (spanCols / DAYS_VISIBLE) * 100;
                        const due = b.folio?.balanceDue ?? 0;

                        return (
                          <button
                            key={b.id}
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onSelectReservation(b.id);
                            }}
                            style={{
                              left: `calc(190px + (100% - 190px) * ${leftPct / 100} + 3px)`,
                              width: `calc((100% - 190px) * ${widthPct / 100} - 6px)`,
                            }}
                            className={cn(
                              "absolute top-1.5 bottom-1.5 rounded-lg border px-2.5 flex items-center justify-between gap-2 text-left shadow-sm transition-all cursor-pointer overflow-hidden z-10",
                              BAR_STYLE[b.status] ?? BAR_STYLE.CONFIRMED
                            )}
                          >
                            <div className="min-w-0">
                              <div className="text-[11px] font-bold truncate leading-tight">
                                {b.guest.name}
                              </div>
                              <div className="text-[9px] opacity-85 truncate">
                                {formatChannelLabel(b.source)} · {b.bookingRef}
                              </div>
                            </div>
                            <span className="text-[10px] font-semibold tabular-nums shrink-0 bg-black/20 px-1.5 py-0.5 rounded">
                              {due > 0 ? `₹${due.toLocaleString("en-IN")}` : "Settled"}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  );
                })}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
