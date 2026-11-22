// Zod validators for all core entities

import { z } from "zod";

// ─── Auth ────────────────────────────────────────────────────────────────────

export const LoginSchema = z.object({
  email:    z.string().email(),
  password: z.string().min(1),
  totpCode: z.string().length(6).optional(),
});

// ─── Guest ───────────────────────────────────────────────────────────────────

const GSTIN_REGEX = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/;

export const GuestSchema = z.object({
  name:          z.string().min(2, "Name must be at least 2 characters"),
  mobile:        z.string().regex(/^[6-9]\d{9}$/, "Enter a valid 10-digit Indian mobile number"),
  email:         z.string().email().optional().or(z.literal("")),
  address:       z.string().optional(),
  city:          z.string().optional(),
  state:         z.string().optional(),
  pincode:       z.string().regex(/^\d{6}$/, "Invalid pincode").optional().or(z.literal("")),
  nationality:   z.string().default("Indian"),
  guestType:     z.enum(["DOMESTIC", "FOREIGN"]).default("DOMESTIC"),
  gstin:         z.string().regex(GSTIN_REGEX, "Invalid GSTIN format").optional().or(z.literal("")),
  purposeOfVisit:z.string().optional(),
  idType:        z.enum(["AADHAAR","PAN","PASSPORT","DRIVING_LICENSE","VOTER_ID","OTHER"]).optional(),
  idNumberMasked:z.string().optional(),
  consentGiven:  z.boolean().default(false),
  // Foreign guest
  passportNumber: z.string().optional(),
  visaNumber:     z.string().optional(),
  visaValidUntil: z.string().datetime().optional(),
  portOfEntry:    z.string().optional(),
  nextDestination:z.string().optional(),
});

// ─── Reservation ─────────────────────────────────────────────────────────────

export const ReservationSchema = z.object({
  guestId:      z.string().cuid(),
  roomId:       z.string().cuid(),
  checkInDate:  z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Use YYYY-MM-DD format"),
  checkOutDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Use YYYY-MM-DD format"),
  numGuests:    z.number().int().min(1).max(6),
  ratePerNight: z.number().positive(),
  source:       z.enum(["WALK_IN","PHONE","OTA","REFERRAL"]).default("WALK_IN"),
  advanceAmount:z.number().min(0).default(0),
  notes:        z.string().optional(),
}).refine((d) => d.checkOutDate > d.checkInDate, {
  message: "Check-out date must be after check-in date",
  path: ["checkOutDate"],
});

// ─── Charge ──────────────────────────────────────────────────────────────────

export const ChargeSchema = z.object({
  reservationId:  z.string().cuid(),
  serviceItemId:  z.string().cuid().optional(),
  description:    z.string().min(1),
  quantity:       z.number().positive().default(1),
  unitRate:       z.number().positive(),
  gstRatePercent: z.number().min(0).max(28),
  discountAmount: z.number().min(0).default(0),
});

// ─── Payment ─────────────────────────────────────────────────────────────────

export const PaymentSchema = z.object({
  invoiceId:     z.string().cuid(),
  amount:        z.number().positive(),
  mode:          z.enum(["CASH","UPI","CARD","BANK_TRANSFER","ADVANCE_ADJUSTMENT"]),
  transactionId: z.string().optional(),
  bankReference: z.string().optional(),
  notes:         z.string().optional(),
});

// ─── Room ────────────────────────────────────────────────────────────────────

export const RoomSchema = z.object({
  number:     z.string().regex(/^[123]0[1-5]$/, "Room number must match pattern 101-305"),
  floor:      z.number().int().min(1).max(3),
  roomTypeId: z.string().cuid(),
  notes:      z.string().optional(),
});

// ─── Room Type ───────────────────────────────────────────────────────────────

export const RoomTypeSchema = z.object({
  name:           z.string().min(1),
  description:    z.string().optional(),
  baseRate:       z.number().positive(),
  maxOccupancy:   z.number().int().min(1).max(10),
  amenities:      z.array(z.string()),
  gstRatePercent: z.number().min(0).max(28),
});
