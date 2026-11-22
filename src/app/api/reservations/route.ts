// Reservations API: GET /api/reservations, POST /api/reservations
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db/prisma";
import { getSession } from "@/lib/auth/session";
import { ReservationSchema } from "@/lib/validators/schemas";

function generateBookingRef(seq: number): string {
  return `RH${String(seq).padStart(4, "0")}`;
}

export async function GET(req: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
  if (session.user.role === "HOUSEKEEPING") return NextResponse.json({ message: "Forbidden" }, { status: 403 });

  const { searchParams } = new URL(req.url);
  const status    = searchParams.get("status");
  const dateParam = searchParams.get("date"); // "today" | YYYY-MM-DD

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const tomorrow = new Date(today);
  tomorrow.setDate(tomorrow.getDate() + 1);

  const whereDate =
    dateParam === "arrivals_today"
      ? { checkInDate:  { gte: today, lt: tomorrow } }
      : dateParam === "departures_today"
      ? { checkOutDate: { gte: today, lt: tomorrow } }
      : dateParam === "in_house"
      ? { status: "CHECKED_IN" as const }
      : {};

  const reservations = await prisma.reservation.findMany({
    where: {
      ...(status ? { status: status as any } : {}),
      ...whereDate,
    },
    include: {
      guest: { select: { id: true, name: true, mobile: true } },
      room:  { include: { roomType: true } },
    },
    orderBy: { checkInDate: "desc" },
    take: 200,
  });

  return NextResponse.json(reservations);
}

export async function POST(req: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
  if (session.user.role === "HOUSEKEEPING" || session.user.role === "ACCOUNTANT") {
    return NextResponse.json({ message: "Forbidden" }, { status: 403 });
  }

  let body: any;
  try {
    body = ReservationSchema.parse(await req.json());
  } catch (e: any) {
    return NextResponse.json({ message: e.errors }, { status: 400 });
  }

  const checkIn  = new Date(body.checkInDate);
  const checkOut = new Date(body.checkOutDate);
  const nights   = Math.round((checkOut.getTime() - checkIn.getTime()) / (1000 * 60 * 60 * 24));

  // Double-booking guard
  const conflict = await prisma.reservation.findFirst({
    where: {
      roomId: body.roomId,
      status: { in: ["CONFIRMED", "CHECKED_IN"] },
      AND: [
        { checkInDate:  { lt: checkOut } },
        { checkOutDate: { gt: checkIn  } },
      ],
    },
  });
  if (conflict) {
    return NextResponse.json(
      { message: `Room is already booked from ${conflict.checkInDate.toISOString().slice(0,10)} to ${conflict.checkOutDate.toISOString().slice(0,10)}` },
      { status: 409 }
    );
  }

  // Get room rate
  const room = await prisma.room.findUnique({
    where: { id: body.roomId },
    include: { roomType: true },
  });
  if (!room) return NextResponse.json({ message: "Room not found" }, { status: 404 });

  // Resolve guest (lookup by mobile)
  let guest = await prisma.guest.findFirst({ where: { mobile: body.guestMobile, isActive: true } });
  if (!guest) {
    // Auto-create a minimal guest record (full registration can follow)
    guest = await prisma.guest.create({
      data: {
        name:         "New Guest",
        mobile:       body.guestMobile,
        consentGiven: false,
      },
    });
  }

  // Generate booking reference
  const count = await prisma.reservation.count();
  const bookingRef = generateBookingRef(count + 1);

  const reservation = await prisma.reservation.create({
    data: {
      bookingRef,
      guestId:       guest.id,
      roomId:        body.roomId,
      checkInDate:   checkIn,
      checkOutDate:  checkOut,
      totalNights:   nights,
      numGuests:     body.numGuests,
      ratePerNight:  room.roomType.baseRate,
      source:        body.source,
      advanceAmount: body.advanceAmount,
      status:        "CONFIRMED",
      notes:         body.notes,
      createdById:   session.user.id,
    },
    include: { guest: true, room: { include: { roomType: true } } },
  });

  // Update room status to RESERVED
  await prisma.room.update({
    where: { id: body.roomId },
    data:  { status: "RESERVED" },
  });

  await prisma.auditLog.create({
    data: {
      userId:   session.user.id,
      action:   "CREATE",
      entity:   "Reservation",
      entityId: reservation.id,
      meta:     JSON.stringify({ bookingRef, roomId: body.roomId, guestId: guest.id }),
    },
  });

  return NextResponse.json(reservation, { status: 201 });
}
