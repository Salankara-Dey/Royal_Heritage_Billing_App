// Reservations API: GET /api/reservations, POST /api/reservations
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db/prisma";
import { getSession } from "@/lib/auth/session";
import { ReservationSchema } from "@/lib/validators/schemas";
import { computeReservationFolio } from "@/lib/utils/folio";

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
      guest: {
        select: {
          id: true,
          name: true,
          mobile: true,
          email: true,
          idType: true,
          idNumberMasked: true,
          consentGiven: true,
        },
      },
      room:    { include: { roomType: true } },
      charges: true,
      invoice: {
        include: {
          lineItems: { orderBy: { slNo: "asc" } },
          payments: true,
        },
      },
    },
    orderBy: { checkInDate: "asc" },
    take: 300,
  });

  return NextResponse.json(
    reservations.map((r) => ({
      ...r,
      folio: computeReservationFolio(r),
    }))
  );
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

  const room = await prisma.room.findFirst({
    where: { OR: [{ id: body.roomId }, { number: body.roomId }] },
    include: { roomType: true },
  });
  if (!room) return NextResponse.json({ message: "Room not found" }, { status: 404 });
  if (room.status === "MAINTENANCE" || room.status === "OUT_OF_ORDER") {
    return NextResponse.json({ message: `Room ${room.number} is currently out of service (${room.status})` }, { status: 409 });
  }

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
    include: {
      guest: true,
      room: { include: { roomType: true } },
      charges: true,
      invoice: { include: { payments: true } },
    },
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
      meta:     JSON.stringify({ bookingRef, roomNumber: room.number, guestId: guest.id, source: body.source }),
    },
  });

  return NextResponse.json(
    { ...reservation, folio: computeReservationFolio(reservation) },
    { status: 201 }
  );
}
