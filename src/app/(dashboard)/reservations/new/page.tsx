"use client";

import { useState, useEffect, Suspense } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useRouter, useSearchParams } from "next/navigation";
import { toast } from "sonner";
import { Loader2, Calendar, BedDouble, Users, IndianRupee } from "lucide-react";
import { differenceInDays, format, parseISO } from "date-fns";

const ReservationFormSchema = z.object({
  guestMobile:   z.string().regex(/^[6-9]\d{9}$/, "Invalid 10-digit mobile number"),
  guestName:     z.string().optional(),
  roomId:        z.string().min(1, "Select a room"),
  checkInDate:   z.string().min(1, "Required"),
  checkOutDate:  z.string().min(1, "Required"),
  numGuests:     z.coerce.number().int().min(1).max(6),
  source:        z.enum(["DIRECT","WALK_IN","PHONE","BOOKING_COM","EXPEDIA","MAKEMYTRIP","OTA","REFERRAL"]),
  advanceAmount: z.coerce.number().min(0).default(0),
  notes:         z.string().optional(),
}).refine((d) => d.checkOutDate > d.checkInDate, {
  message: "Check-out must be after check-in",
  path: ["checkOutDate"],
});

type FormData = z.infer<typeof ReservationFormSchema>;

interface RoomOption {
  id: string;
  number: string;
  status: string;
  roomType: { name: string; baseRate: number | string; gstRatePercent: number | string };
}

function NewReservationForm() {
  const router       = useRouter();
  const searchParams = useSearchParams();
  const [rooms, setRooms]             = useState<RoomOption[]>([]);
  const [loading, setLoading]         = useState(false);
  const [nights, setNights]           = useState(0);
  const [foundGuest, setFoundGuest]   = useState<string>("");

  const { register, handleSubmit, watch, setValue, formState: { errors } } = useForm<FormData>({
    resolver: zodResolver(ReservationFormSchema),
    defaultValues: {
      source: "DIRECT",
      numGuests: 1,
      advanceAmount: 0,
      checkInDate: searchParams.get("checkIn") ?? format(new Date(), "yyyy-MM-dd"),
      roomId: searchParams.get("room") ?? "",
    },
  });

  useEffect(() => {
    fetch("/api/rooms")
      .then((r) => (r.ok ? r.json() : []))
      .then((list: RoomOption[]) => {
        setRooms(list);
        const param = searchParams.get("room");
        if (param) {
          const match = list.find((rm) => rm.id === param || rm.number === param);
          if (match) setValue("roomId", match.id);
        }
      });
  }, [searchParams, setValue]);

  const checkIn  = watch("checkInDate");
  const checkOut = watch("checkOutDate");
  const roomId   = watch("roomId");

  useEffect(() => {
    if (checkIn && checkOut && checkOut > checkIn) {
      setNights(differenceInDays(parseISO(checkOut), parseISO(checkIn)));
    } else {
      setNights(0);
    }
  }, [checkIn, checkOut]);

  const selectedRoom = rooms.find((r) => r.id === roomId);
  const selectedRate = Number(selectedRoom?.roomType.baseRate ?? 0);
  const gstPercent   = Number(selectedRoom?.roomType.gstRatePercent ?? 12);

  const handleGuestLookup = async (mobile: string) => {
    if (mobile.length !== 10) { setFoundGuest(""); return; }
    try {
      const res  = await fetch(`/api/guests?q=${mobile}`);
      const data = await res.json();
      if (data.length > 0) {
        setFoundGuest(data[0].name);
        setValue("guestName", data[0].name);
        toast.success(`Returning guest: ${data[0].name}`);
      } else {
        setFoundGuest("");
      }
    } catch {
      setFoundGuest("");
    }
  };

  const estimatedTotal = nights * selectedRate;
  const gstAmount      = Math.round(estimatedTotal * (gstPercent / 100) * 100) / 100;
  const grandTotal     = Math.round(estimatedTotal + gstAmount);

  const onSubmit = async (data: FormData) => {
    setLoading(true);
    try {
      const res = await fetch("/api/reservations", {
        method:  "POST",
        headers: { "Content-Type": "application/json" },
        body:    JSON.stringify(data),
      });
      const json = await res.json();
      if (!res.ok) { toast.error(json.message ?? "Failed to create reservation"); return; }
      toast.success(`Reservation created! Ref: ${json.bookingRef}`);
      router.push("/reservations");
    } catch {
      toast.error("Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6 animate-fade-in">
      <div>
        <h1 className="font-serif text-2xl text-navy-700">New Reservation</h1>
        <p className="text-muted-foreground text-sm">Walk-in, phone booking or OTA</p>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-5" noValidate>
        {/* ── Guest ── */}
        <section className="bg-white rounded-2xl border shadow-sm p-6 space-y-4">
          <h2 className="font-semibold text-navy-700 flex items-center gap-2"><Users size={16}/> Guest</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="form-label">Guest Mobile *</label>
              <input
                {...register("guestMobile")}
                type="tel"
                maxLength={10}
                placeholder="9876543210"
                className="form-input"
                onChange={(e) => {
                  register("guestMobile").onChange(e);
                  handleGuestLookup(e.target.value);
                }}
              />
              {errors.guestMobile && <p className="form-error">{errors.guestMobile.message}</p>}
            </div>

            <div>
              <label className="form-label">Guest Name {foundGuest ? "(Matched)" : "(For New Walk-in)"}</label>
              <input
                {...register("guestName")}
                type="text"
                placeholder="Enter full name"
                className="form-input"
              />
              {foundGuest && (
                <p className="text-xs text-emerald-700 mt-1">✓ Returning guest matched automatically</p>
              )}
            </div>

            <div>
              <label className="form-label">Booking Channel *</label>
              <select {...register("source")} className="form-input">
                <option value="DIRECT">Direct Website / Front Desk</option>
                <option value="WALK_IN">Walk-in</option>
                <option value="PHONE">Phone Inquiry</option>
                <option value="BOOKING_COM">Booking.com</option>
                <option value="EXPEDIA">Expedia</option>
                <option value="MAKEMYTRIP">MakeMyTrip</option>
                <option value="REFERRAL">Referral</option>
              </select>
            </div>
            <div>
              <label className="form-label">Number of Guests *</label>
              <input {...register("numGuests")} type="number" min={1} max={6} className="form-input" />
            </div>
          </div>
        </section>

        {/* ── Dates & Room ── */}
        <section className="bg-white rounded-2xl border shadow-sm p-6 space-y-4">
          <h2 className="font-semibold text-navy-700 flex items-center gap-2"><Calendar size={16}/> Stay Details</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="form-label">Check-in Date *</label>
              <input
                {...register("checkInDate")}
                type="date"
                className="form-input"
              />
              {errors.checkInDate && <p className="form-error">{errors.checkInDate.message}</p>}
            </div>
            <div>
              <label className="form-label">Check-out Date *</label>
              <input
                {...register("checkOutDate")}
                type="date"
                min={checkIn || format(new Date(), "yyyy-MM-dd")}
                className="form-input"
              />
              {errors.checkOutDate && <p className="form-error">{errors.checkOutDate.message}</p>}
            </div>
            <div className="flex items-end">
              <div className="bg-navy-50 border border-navy-200 rounded-xl p-3 w-full text-center">
                <p className="text-2xl font-bold text-navy-700">{nights}</p>
                <p className="text-xs text-muted-foreground">Night{nights !== 1 ? "s" : ""}</p>
              </div>
            </div>
          </div>

          <div>
            <label className="form-label flex items-center gap-2"><BedDouble size={14}/> Room *</label>
            <select {...register("roomId")} className="form-input">
              <option value="">Select room…</option>
              {rooms.map((r) => (
                <option key={r.id} value={r.id}>
                  Room {r.number} · {r.roomType.name} · ₹{Number(r.roomType.baseRate).toLocaleString("en-IN")}/night ({r.status})
                </option>
              ))}
            </select>
            {errors.roomId && <p className="form-error">{errors.roomId.message}</p>}
          </div>
        </section>

        {/* ── Payment Preview ── */}
        {nights > 0 && selectedRate > 0 && (
          <section className="bg-navy-700 text-white rounded-2xl p-6">
            <h2 className="font-semibold mb-4 flex items-center gap-2"><IndianRupee size={16}/> Estimated Bill</h2>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-gold-200">{nights} night{nights > 1 ? "s" : ""} × ₹{selectedRate.toLocaleString("en-IN")}</span>
                <span>₹{estimatedTotal.toLocaleString("en-IN")}</span>
              </div>
              <div className="flex justify-between text-gold-300 text-xs">
                <span>GST ({gstPercent}%)</span>
                <span>₹{gstAmount.toLocaleString("en-IN")}</span>
              </div>
              <div className="border-t border-navy-500 pt-2 flex justify-between font-bold">
                <span>Estimated Grand Total</span>
                <span className="text-gold-400 text-lg">₹{grandTotal.toLocaleString("en-IN")}</span>
              </div>
            </div>
            <div className="mt-4">
              <label className="block text-sm text-gold-200 mb-1">Advance Deposit (₹)</label>
              <input
                {...register("advanceAmount")}
                type="number"
                min={0}
                max={grandTotal}
                className="form-input bg-navy-800 border-navy-500 text-white placeholder-navy-400"
              />
            </div>
          </section>
        )}

        {/* ── Notes ── */}
        <section className="bg-white rounded-2xl border shadow-sm p-6">
          <label className="form-label">Notes / Special Requests</label>
          <textarea {...register("notes")} rows={3} className="form-input resize-none" placeholder="Any special requests or notes…" />
        </section>

        {/* ── Actions ── */}
        <div className="flex justify-end gap-3">
          <button type="button" onClick={() => router.back()} className="px-6 py-2.5 border rounded-xl text-sm text-navy-700 hover:bg-navy-50 transition-colors">
            Cancel
          </button>
          <button
            type="submit"
            disabled={loading}
            className="px-8 py-2.5 bg-navy-700 hover:bg-navy-800 text-white rounded-xl text-sm font-medium transition-colors disabled:opacity-60 flex items-center gap-2"
          >
            {loading && <Loader2 size={14} className="animate-spin" />}
            Confirm Reservation
          </button>
        </div>
      </form>
    </div>
  );
}

export default function NewReservationPage() {
  return (
    <Suspense fallback={<div className="py-12 text-center text-muted-foreground">Loading booking form…</div>}>
      <NewReservationForm />
    </Suspense>
  );
}
