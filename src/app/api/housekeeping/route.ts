// Housekeeping API: GET /api/housekeeping, POST /api/housekeeping, PATCH /api/housekeeping
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db/prisma";
import { getSession } from "@/lib/auth/session";

export async function GET(req: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
  if (session.user.role === "ACCOUNTANT") {
    return NextResponse.json({ message: "Forbidden" }, { status: 403 });
  }

  const { searchParams } = new URL(req.url);
  const dateStr = searchParams.get("date") ?? new Date().toISOString().slice(0, 10);
  const date = new Date(dateStr);
  date.setHours(0, 0, 0, 0);

  const [tasks, rooms, maintenanceLogs] = await Promise.all([
    prisma.housekeepingTask.findMany({
      where: { scheduledDate: { gte: date, lt: new Date(date.getTime() + 86400_000) } },
      include: { assignedTo: { select: { id: true, name: true } } },
      orderBy: { updatedAt: "desc" },
    }),
    prisma.room.findMany({
      where: { isActive: true },
      include: {
        roomType: true,
        reservations: {
          where: { status: "CHECKED_IN" },
          include: { guest: { select: { name: true } } },
          take: 1,
        },
      },
      orderBy: [{ floor: "asc" }, { number: "asc" }],
    }),
    prisma.maintenanceLog.findMany({
      include: { room: { select: { number: true, floor: true } } },
      orderBy: [{ status: "asc" }, { reportedAt: "desc" }],
      take: 50,
    }),
  ]);

  return NextResponse.json({ tasks, rooms, maintenanceLogs });
}

export async function POST(req: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
  if (session.user.role === "ACCOUNTANT") {
    return NextResponse.json({ message: "Forbidden" }, { status: 403 });
  }

  const body = await req.json();

  if (body.type === "MAINTENANCE") {
    const { roomId, issue, notes, markRoomMaintenance } = body;
    if (!roomId || !issue) {
      return NextResponse.json({ message: "roomId and issue are required" }, { status: 400 });
    }

    const log = await prisma.maintenanceLog.create({
      data: {
        roomId,
        issue,
        notes: notes ?? null,
        reportedBy: session.user.name,
        status: "OPEN",
      },
      include: { room: { select: { number: true, floor: true } } },
    });

    if (markRoomMaintenance) {
      const prev = await prisma.room.findUnique({ where: { id: roomId } });
      await prisma.room.update({ where: { id: roomId }, data: { status: "OUT_OF_ORDER" } });
      if (prev) {
        await prisma.roomStatusLog.create({
          data: {
            roomId,
            fromStatus: prev.status,
            toStatus: "OUT_OF_ORDER",
            reason: issue,
            changedBy: session.user.id,
          },
        });
      }
    }

    await prisma.auditLog.create({
      data: {
        userId: session.user.id,
        action: "MAINTENANCE_REPORTED",
        entity: "MaintenanceLog",
        entityId: log.id,
        meta: JSON.stringify({ roomId, issue }),
      },
    });

    return NextResponse.json(log, { status: 201 });
  }

  const { roomId, scheduledDate, assignedToId, notes } = body;
  if (!roomId) {
    return NextResponse.json({ message: "roomId required" }, { status: 400 });
  }

  const task = await prisma.housekeepingTask.create({
    data: {
      roomId,
      scheduledDate: scheduledDate ? new Date(scheduledDate) : new Date(),
      assignedToId: assignedToId ?? session.user.id,
      notes,
      status: "PENDING",
    },
  });

  return NextResponse.json(task, { status: 201 });
}

export async function PATCH(req: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
  if (session.user.role === "ACCOUNTANT") {
    return NextResponse.json({ message: "Forbidden" }, { status: 403 });
  }

  const body = await req.json();

  if (body.type === "RESOLVE_MAINTENANCE") {
    const log = await prisma.maintenanceLog.update({
      where: { id: body.id },
      data: {
        status: "RESOLVED",
        resolvedAt: new Date(),
        resolvedBy: session.user.name,
      },
    });

    if (body.markRoomAvailable) {
      await prisma.room.update({
        where: { id: log.roomId },
        data: { status: "AVAILABLE", cleanlinessStatus: "CLEAN" },
      });
    }

    await prisma.auditLog.create({
      data: {
        userId: session.user.id,
        action: "MAINTENANCE_RESOLVED",
        entity: "MaintenanceLog",
        entityId: log.id,
      },
    });

    return NextResponse.json(log);
  }

  const { roomId, cleanlinessStatus, status } = body;
  const room = await prisma.room.findUnique({ where: { id: roomId } });
  if (!room) return NextResponse.json({ message: "Room not found" }, { status: 404 });

  if (cleanlinessStatus && !["CLEAN", "DIRTY", "CLEANING", "INSPECTED"].includes(cleanlinessStatus)) {
    return NextResponse.json({ message: "Invalid cleanlinessStatus" }, { status: 400 });
  }
  if (status && !["AVAILABLE", "OCCUPIED", "RESERVED", "MAINTENANCE", "OUT_OF_ORDER"].includes(status)) {
    return NextResponse.json({ message: "Invalid occupancy status" }, { status: 400 });
  }

  const nextClean = cleanlinessStatus ?? room.cleanlinessStatus;
  const nextOcc = status ?? room.status;

  const updatedRoom = await prisma.room.update({
    where: { id: roomId },
    data: {
      cleanlinessStatus: nextClean,
      status: nextOcc,
    },
  });

  await prisma.roomStatusLog.create({
    data: {
      roomId,
      fromStatus: `${room.status}/${room.cleanlinessStatus}`,
      toStatus: `${nextOcc}/${nextClean}`,
      reason: "Housekeeping board update",
      changedBy: session.user.id,
    },
  });

  if (cleanlinessStatus) {
    const taskStatus =
      cleanlinessStatus === "INSPECTED" || cleanlinessStatus === "CLEAN"
        ? "COMPLETED"
        : cleanlinessStatus === "CLEANING"
        ? "IN_PROGRESS"
        : "PENDING";

    await prisma.housekeepingTask.create({
      data: {
        roomId,
        scheduledDate: new Date(),
        status: taskStatus,
        startedAt: cleanlinessStatus === "CLEANING" ? new Date() : null,
        completedAt: cleanlinessStatus === "CLEAN" || cleanlinessStatus === "INSPECTED" ? new Date() : null,
        assignedToId: session.user.id,
        notes: `Cleanliness set to ${cleanlinessStatus}`,
      },
    });
  }

  return NextResponse.json(updatedRoom);
}
