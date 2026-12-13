"use client";

import { cn } from "@/lib/utils/cn";

export type BadgeTone =
  | "emerald"
  | "blue"
  | "amber"
  | "orange"
  | "violet"
  | "teal"
  | "rose"
  | "slate"
  | "navy";

const TONE_MAP: Record<BadgeTone, string> = {
  emerald: "bg-emerald-50 text-emerald-700 border-emerald-200",
  blue:    "bg-blue-50 text-blue-700 border-blue-200",
  amber:   "bg-amber-50 text-amber-800 border-amber-200",
  orange:  "bg-orange-50 text-orange-700 border-orange-200",
  violet:  "bg-violet-50 text-violet-700 border-violet-200",
  teal:    "bg-teal-50 text-teal-700 border-teal-200",
  rose:    "bg-rose-50 text-rose-700 border-rose-200",
  slate:   "bg-slate-100 text-slate-700 border-slate-200",
  navy:    "bg-navy-50 text-navy-700 border-navy-200",
};

const DOT_MAP: Record<BadgeTone, string> = {
  emerald: "bg-emerald-500",
  blue:    "bg-blue-500",
  amber:   "bg-amber-500",
  orange:  "bg-orange-500",
  violet:  "bg-violet-500",
  teal:    "bg-teal-500",
  rose:    "bg-rose-500",
  slate:   "bg-slate-500",
  navy:    "bg-navy-600",
};

const STATUS_META: Record<string, { label: string; tone: BadgeTone }> = {
  // Room Occupancy
  AVAILABLE:    { label: "Available",    tone: "emerald" },
  OCCUPIED:     { label: "Occupied",     tone: "blue" },
  RESERVED:     { label: "Reserved",     tone: "amber" },
  MAINTENANCE:  { label: "Maintenance",  tone: "rose" },
  OUT_OF_ORDER: { label: "Out of Order", tone: "slate" },

  // Cleanliness
  CLEAN:        { label: "Clean",        tone: "emerald" },
  DIRTY:        { label: "Dirty",        tone: "orange" },
  CLEANING:     { label: "Cleaning",     tone: "violet" },
  INSPECTED:    { label: "Inspected",    tone: "teal" },

  // Reservations
  PENDING:      { label: "Pending",      tone: "amber" },
  CONFIRMED:    { label: "Confirmed",    tone: "amber" },
  CHECKED_IN:   { label: "Checked In",   tone: "blue" },
  CHECKED_OUT:  { label: "Checked Out",  tone: "slate" },
  CANCELLED:    { label: "Cancelled",    tone: "rose" },
  NO_SHOW:      { label: "No Show",      tone: "rose" },

  // Payments
  PAID:         { label: "Paid",         tone: "emerald" },
  PARTIAL:      { label: "Partial",      tone: "amber" },
  REFUNDED:     { label: "Refunded",     tone: "slate" },

  // Booking Channels
  DIRECT:       { label: "Direct",       tone: "navy" },
  WALK_IN:      { label: "Walk-in",      tone: "teal" },
  PHONE:        { label: "Phone",        tone: "slate" },
  BOOKING_COM:  { label: "Booking.com",  tone: "blue" },
  EXPEDIA:      { label: "Expedia",      tone: "amber" },
  MAKEMYTRIP:   { label: "MakeMyTrip",   tone: "rose" },
  OTA:          { label: "OTA",          tone: "violet" },
  REFERRAL:     { label: "Referral",     tone: "emerald" },
};

interface StatusBadgeProps {
  status: string;
  label?: string;
  tone?: BadgeTone;
  dot?: boolean;
  className?: string;
}

export function StatusBadge({
  status,
  label,
  tone,
  dot = false,
  className,
}: StatusBadgeProps) {
  const mapped = STATUS_META[status];
  const resolvedTone = tone ?? mapped?.tone ?? "slate";
  const resolvedLabel = label ?? mapped?.label ?? status.replace(/_/g, " ");

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold border whitespace-nowrap",
        TONE_MAP[resolvedTone],
        className
      )}
    >
      {dot && <span className={cn("w-1.5 h-1.5 rounded-full", DOT_MAP[resolvedTone])} />}
      {resolvedLabel}
    </span>
  );
}

export function formatChannelLabel(source: string): string {
  return STATUS_META[source]?.label ?? source.replace(/_/g, " ");
}
