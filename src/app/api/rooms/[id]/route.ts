import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db/prisma";
import { getSession } from "@/lib/auth/session";

const VALID_OCCUPANCY_STATUSES = [
  "AVAILABLE",
  "OCCUPIED",
  "RESERVED",
  "DIRTY",
  "CLEANING",
  "MAINTENANCE",
  "OUT_OF_ORDER",
];

const VALID_CLEANLINESS_STATUSES = [
  "CLEAN",
  "DIRTY",
  "CLEANING",
  "INSPECTED",
];

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await getSession();
  if (!session) return NextResponse.json({ message: "Unauthorized" }, { status: 401 });

  const { id } = await params;

  const room = await prisma.room.findFirst({
    where: { OR: [{ id }, { number: id }] },
    include: {
      roomType: true,
      reservations: {
        include: { guest: { select: { id: true, name: true, mobile: true } } },
        orderBy: { checkInDate: "desc" },
        take: 10,
      },
      statusLogs: {
        orderBy: { changedAt: "desc" },
        take: 15,
      },
      maintenanceLogs: {
        orderBy: { reportedAt: "desc" },
        take: 10,
      },
    },
  });

  if (!room) return NextResponse.json({ message: "Room not found" }, { status: 404 });
  return NextResponse.json(room);
}

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await getSession();
  if (!session) return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
  if (session.user.role === "ACCOUNTANT") {
    return NextResponse.json({ message: "Forbidden" }, { status: 403 });
  }

  const { id } = await params;
  const body = await req.json();

  const existing = await prisma.room.findFirst({
    where: { OR: [{ id }, { number: id }] },
  });
  if (!existing) return NextResponse.json({ message: "Room not found" }, { status: 404 });

  const nextStatus = body.status ?? existing.status;
  if (!VALID_OCCUPANCY_STATUSES.includes(nextStatus)) {
    return NextResponse.json({ message: "Invalid room status" }, { status: 400 });
  }

  const nextCleanliness = body.cleanlinessStatus ?? existing.cleanlinessStatus ?? "CLEAN";
  if (!VALID_CLEANLINESS_STATUSES.includes(nextCleanliness)) {
    return NextResponse.json({ message: "Invalid cleanliness status" }, { status: 400 });
  }

  if (
    session.user.role === "HOUSEKEEPING" &&
    body.status &&
    !["AVAILABLE", "MAINTENANCE", "OUT_OF_ORDER"].includes(nextStatus)
  ) {
    return NextResponse.json({ message: "Forbidden status transition" }, { status: 403 });
  }

  const updated = await prisma.room.update({
    where: { id: existing.id },
    data: {
      status: nextStatus,
      cleanlinessStatus: nextCleanliness,
      notes: body.notes !== undefined ? body.notes : existing.notes,
    },
    include: { roomType: true },
  });

  if (nextStatus !== existing.status || nextCleanliness !== existing.cleanlinessStatus) {
    await prisma.roomStatusLog.create({
      data: {
        roomId: existing.id,
        fromStatus: `${existing.status}/${existing.cleanlinessStatus}`,
        toStatus: `${nextStatus}/${nextCleanliness}`,
        reason: body.reason ?? null,
        changedBy: session.user.id,
      },
    });
  }

  await prisma.auditLog.create({
    data: {
      userId: session.user.id,
      action: "ROOM_STATUS_CHANGED",
      entity: "Room",
      entityId: existing.id,
      meta: JSON.stringify({
        number: existing.number,
        from: `${existing.status}/${existing.cleanlinessStatus}`,
        to: `${nextStatus}/${nextCleanliness}`,
      }),
    },
  });

  return NextResponse.json(updated);
}
