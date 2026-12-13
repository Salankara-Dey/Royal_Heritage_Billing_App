import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db/prisma";
import { getSession } from "@/lib/auth/session";
import { ChargeSchema } from "@/lib/validators/schemas";
import { computeReservationFolio } from "@/lib/utils/folio";

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await getSession();
  if (!session) return NextResponse.json({ message: "Unauthorized" }, { status: 401 });

  const { id } = await params;
  const reservation = await prisma.reservation.findUnique({
    where: { id },
    include: {
      guest: true,
      room: { include: { roomType: true } },
      charges: { orderBy: { chargedAt: "asc" } },
      invoice: { include: { lineItems: { orderBy: { slNo: "asc" } }, payments: true } },
    },
  });

  if (!reservation) return NextResponse.json({ message: "Reservation not found" }, { status: 404 });
  return NextResponse.json({
    ...reservation,
    folio: computeReservationFolio(reservation),
  });
}

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await getSession();
  if (!session) return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
  if (session.user.role === "HOUSEKEEPING" || session.user.role === "ACCOUNTANT") {
    return NextResponse.json({ message: "Forbidden" }, { status: 403 });
  }

  const { id } = await params;
  const body = await req.json();
  const action: string = body.action;

  const reservation = await prisma.reservation.findUnique({
    where: { id },
    include: { room: true },
  });
  if (!reservation) return NextResponse.json({ message: "Reservation not found" }, { status: 404 });

  if (action === "CHECK_IN") {
    if (!["CONFIRMED", "PENDING"].includes(reservation.status)) {
      return NextResponse.json({ message: "Cannot check in from current status" }, { status: 400 });
    }
    if (reservation.room.cleanlinessStatus === "DIRTY") {
      // Allow override if explicitly passed, otherwise warn
      if (!body.allowDirtyOverride) {
        return NextResponse.json(
          { message: `Room ${reservation.room.number} is marked Dirty. Inspect/clean first or confirm override.` },
          { status: 409 }
        );
      }
    }

    const updated = await prisma.reservation.update({
      where: { id },
      data: { status: "CHECKED_IN", actualCheckIn: new Date() },
    });
    await prisma.room.update({
      where: { id: reservation.roomId },
      data: { status: "OCCUPIED" },
    });
    await prisma.roomStatusLog.create({
      data: {
        roomId: reservation.roomId,
        fromStatus: reservation.room.status,
        toStatus: "OCCUPIED",
        reason: `Check-in ${reservation.bookingRef}`,
        changedBy: session.user.id,
      },
    });
    await prisma.auditLog.create({
      data: {
        userId: session.user.id,
        action: "CHECK_IN",
        entity: "Reservation",
        entityId: id,
        meta: JSON.stringify({ bookingRef: reservation.bookingRef, room: reservation.room.number }),
      },
    });
    return NextResponse.json(updated);
  }

  if (action === "CHECK_OUT") {
    if (reservation.status !== "CHECKED_IN") {
      return NextResponse.json({ message: "Guest is not currently checked in" }, { status: 400 });
    }
    const updated = await prisma.reservation.update({
      where: { id },
      data: { status: "CHECKED_OUT", actualCheckOut: new Date() },
    });
    await prisma.room.update({
      where: { id: reservation.roomId },
      data: { status: "AVAILABLE", cleanlinessStatus: "DIRTY" },
    });
    await prisma.housekeepingTask.create({
      data: {
        roomId: reservation.roomId,
        scheduledDate: new Date(),
        status: "PENDING",
        notes: `Checkout cleaning (${reservation.bookingRef})`,
      },
    });
    await prisma.roomStatusLog.create({
      data: {
        roomId: reservation.roomId,
        fromStatus: `${reservation.room.status}/${reservation.room.cleanlinessStatus}`,
        toStatus: "AVAILABLE/DIRTY",
        reason: `Check-out ${reservation.bookingRef}`,
        changedBy: session.user.id,
      },
    });
    await prisma.auditLog.create({
      data: {
        userId: session.user.id,
        action: "CHECK_OUT",
        entity: "Reservation",
        entityId: id,
        meta: JSON.stringify({ bookingRef: reservation.bookingRef, room: reservation.room.number }),
      },
    });
    return NextResponse.json(updated);
  }

  if (action === "REASSIGN_ROOM") {
    const newRoomId = String(body.roomId ?? "");
    if (!newRoomId) {
      return NextResponse.json({ message: "Target roomId required" }, { status: 400 });
    }
    if (newRoomId === reservation.roomId) {
      return NextResponse.json(reservation);
    }

    const targetRoom = await prisma.room.findUnique({
      where: { id: newRoomId },
      include: { roomType: true },
    });
    if (!targetRoom) return NextResponse.json({ message: "Target room not found" }, { status: 404 });
    if (["MAINTENANCE", "OUT_OF_ORDER"].includes(targetRoom.status)) {
      return NextResponse.json({ message: `Room ${targetRoom.number} is out of service` }, { status: 409 });
    }

    const conflict = await prisma.reservation.findFirst({
      where: {
        id: { not: id },
        roomId: targetRoom.id,
        status: { in: ["CONFIRMED", "CHECKED_IN"] },
        AND: [
          { checkInDate: { lt: reservation.checkOutDate } },
          { checkOutDate: { gt: reservation.checkInDate } },
        ],
      },
    });
    if (conflict) {
      return NextResponse.json(
        { message: `Room ${targetRoom.number} has an overlapping booking (${conflict.bookingRef})` },
        { status: 409 }
      );
    }

    const updated = await prisma.reservation.update({
      where: { id },
      data: {
        roomId: targetRoom.id,
        ...(body.updateRate ? { ratePerNight: targetRoom.roomType.baseRate } : {}),
      },
      include: { room: { include: { roomType: true } } },
    });

    if (reservation.status === "CHECKED_IN") {
      await prisma.room.update({
        where: { id: reservation.roomId },
        data: { status: "AVAILABLE", cleanlinessStatus: "DIRTY" },
      });
      await prisma.room.update({
        where: { id: targetRoom.id },
        data: { status: "OCCUPIED" },
      });
    } else if (reservation.status === "CONFIRMED") {
      if (reservation.room.status === "RESERVED") {
        await prisma.room.update({ where: { id: reservation.roomId }, data: { status: "AVAILABLE" } });
      }
      if (targetRoom.status === "AVAILABLE") {
        await prisma.room.update({ where: { id: targetRoom.id }, data: { status: "RESERVED" } });
      }
    }

    await prisma.auditLog.create({
      data: {
        userId: session.user.id,
        action: "ROOM_REASSIGNED",
        entity: "Reservation",
        entityId: id,
        meta: JSON.stringify({
          bookingRef: reservation.bookingRef,
          fromRoom: reservation.room.number,
          toRoom: targetRoom.number,
        }),
      },
    });

    return NextResponse.json(updated);
  }

  if (action === "CANCEL" || action === "NO_SHOW") {
    if (["CHECKED_OUT", "CANCELLED"].includes(reservation.status)) {
      return NextResponse.json({ message: "Cannot cancel completed reservation" }, { status: 400 });
    }
    const updated = await prisma.reservation.update({
      where: { id },
      data: {
        status: action === "CANCEL" ? "CANCELLED" : "NO_SHOW",
        cancellationReason: body.reason ?? null,
        noShowAt: action === "NO_SHOW" ? new Date() : null,
      },
    });
    if (reservation.room.status === "RESERVED") {
      await prisma.room.update({
        where: { id: reservation.roomId },
        data: { status: "AVAILABLE" },
      });
    }
    await prisma.auditLog.create({
      data: {
        userId: session.user.id,
        action,
        entity: "Reservation",
        entityId: id,
        meta: JSON.stringify({ bookingRef: reservation.bookingRef }),
      },
    });
    return NextResponse.json(updated);
  }

  if (action === "ADD_CHARGE") {
    let parsed;
    try {
      parsed = ChargeSchema.parse({ ...body, reservationId: id });
    } catch (e: any) {
      return NextResponse.json({ message: e.errors?.[0]?.message ?? "Invalid charge" }, { status: 400 });
    }

    const amount = parsed.quantity * parsed.unitRate;
    const charge = await prisma.charge.create({
      data: {
        reservationId: id,
        serviceItemId: parsed.serviceItemId ?? null,
        description: parsed.description,
        quantity: parsed.quantity,
        unitRate: parsed.unitRate,
        amount,
        gstRatePercent: parsed.gstRatePercent,
        discountAmount: parsed.discountAmount,
        addedBy: session.user.id,
      },
    });

    await prisma.auditLog.create({
      data: {
        userId: session.user.id,
        action: "ADD_CHARGE",
        entity: "Charge",
        entityId: charge.id,
        meta: JSON.stringify({ reservationId: id, description: parsed.description, amount }),
      },
    });

    return NextResponse.json(charge, { status: 201 });
  }

  return NextResponse.json({ message: "Invalid action" }, { status: 400 });
}
