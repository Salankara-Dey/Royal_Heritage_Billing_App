// Reservations API: GET /api/reservations, POST /api/reservations
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db/prisma";
import { getSession } from "@/lib/auth/session";
import { ReservationSchema } from "@/lib/validators/schemas";

function generateBookingRef(seq: number): string {
  return `RH${String(1132 + seq).padStart(4, "0")}`;
}

export async function GET(req: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
  if (session.user.role === "HOUSEKEEPING") {
    return NextResponse.json({ message: "Forbidden" }, { status: 403 });
  }

  const { searchParams } = new URL(req.url);
  const status    = searchParams.get("status");
  const dateParam = searchParams.get("date"); // arrivals_today | departures_today | in_house
  const q         = searchParams.get("q")?.trim();

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const tomorrow = new Date(today);
  tomorrow.setDate(tomorrow.getDate() + 1);

  const whereDate =
    dateParam === "arrivals_today"
      ? { checkInDate:  { gte: today, lt: tomorrow }, status: { in: ["CONFIRMED", "PENDING"] } }
      : dateParam === "departures_today"
      ? { checkOutDate: { gte: today, lt: tomorrow }, status: "CHECKED_IN" }
      : dateParam === "in_house"
      ? { status: "CHECKED_IN" }
      : {};

  const reservations = await prisma.reservation.findMany({
    where: {
      ...(status ? { status } : {}),
      ...whereDate,
      ...(q
        ? {
            OR: [
              { bookingRef: { contains: q } },
              { guest: { name: { contains: q } } },
              { guest: { mobile: { contains: q } } },
              { room: { number: { contains: q } } },
            ],
          }
        : {}),
    },
    include: {
      guest: { select: { id: true, name: true, mobile: true } },
      room:  { include: { roomType: true } },
      charges: true,
      invoice: { select: { id: true, invoiceNumber: true, grandTotal: true, paymentStatus: true } },
    },
    orderBy: { createdAt: "desc" },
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
    return NextResponse.json({ message: e.errors?.[0]?.message ?? "Validation error" }, { status: 400 });
  }

  const checkIn  = new Date(body.checkInDate);
  const checkOut = new Date(body.checkOutDate);
  const nights   = Math.max(1, Math.round((checkOut.getTime() - checkIn.getTime()) / (1000 * 60 * 60 * 24)));

  // Accept either room id or room number (e.g. "205")
  const room = await prisma.room.findFirst({
    where: { OR: [{ id: body.roomId }, { number: body.roomId }] },
    include: { roomType: true },
  });
  if (!room) return NextResponse.json({ message: "Room not found" }, { status: 404 });
  if (room.status === "MAINTENANCE" || room.status === "OUT_OF_ORDER") {
    return NextResponse.json({ message: `Room ${room.number} is currently under maintenance` }, { status: 409 });
  }

  // Double-booking guard
  const conflict = await prisma.reservation.findFirst({
    where: {
      roomId: room.id,
      status: { in: ["CONFIRMED", "CHECKED_IN"] },
      AND: [
        { checkInDate:  { lt: checkOut } },
        { checkOutDate: { gt: checkIn  } },
      ],
    },
  });
  if (conflict) {
    return NextResponse.json(
      { message: `Room ${room.number} is already booked from ${conflict.checkInDate.toISOString().slice(0,10)} to ${conflict.checkOutDate.toISOString().slice(0,10)}` },
      { status: 409 }
    );
  }

  // Resolve or auto-create guest by mobile
  let guest = await prisma.guest.findFirst({ where: { mobile: body.guestMobile, isActive: true } });
  if (!guest) {
    guest = await prisma.guest.create({
      data: {
        name:         body.guestName?.trim() || `Guest ${body.guestMobile.slice(-4)}`,
        mobile:       body.guestMobile,
        consentGiven: false,
      },
    });
  }

  const count = await prisma.reservation.count();
  let bookingRef = generateBookingRef(count + 1);
  // Ensure uniqueness
  while (await prisma.reservation.findUnique({ where: { bookingRef } })) {
    bookingRef = generateBookingRef(count + Math.floor(Math.random() * 900) + 2);
  }

  const ratePerNight = body.ratePerNight ?? Number(room.roomType.baseRate);

  const reservation = await prisma.reservation.create({
    data: {
      bookingRef,
      guestId:       guest.id,
      roomId:        room.id,
      checkInDate:   checkIn,
      checkOutDate:  checkOut,
      totalNights:   nights,
      numGuests:     body.numGuests,
      ratePerNight,
      source:        body.source,
      advanceAmount: body.advanceAmount,
      status:        "CONFIRMED",
      notes:         body.notes,
      createdById:   session.user.id,
    },
    include: { guest: true, room: { include: { roomType: true } } },
  });

  if (room.status === "AVAILABLE") {
    await prisma.room.update({
      where: { id: room.id },
      data:  { status: "RESERVED" },
    });
  }

  await prisma.auditLog.create({
    data: {
      userId:   session.user.id,
      action:   "CREATE",
      entity:   "Reservation",
      entityId: reservation.id,
      meta:     JSON.stringify({ bookingRef, roomNumber: room.number, guestId: guest.id }),
    },
  });

  return NextResponse.json(reservation, { status: 201 });
}
