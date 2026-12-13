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
      include: { roomType: true },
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
      await prisma.room.update({ where: { id: roomId }, data: { status: "MAINTENANCE" } });
      if (prev) {
        await prisma.roomStatusLog.create({
          data: {
            roomId,
            fromStatus: prev.status,
            toStatus: "MAINTENANCE",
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
        data: { status: "AVAILABLE" },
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

  const { roomId, status } = body;
  if (!roomId || !["AVAILABLE", "DIRTY", "CLEANING", "MAINTENANCE"].includes(status)) {
    return NextResponse.json({ message: "Valid roomId and housekeeping status required" }, { status: 400 });
  }

  const room = await prisma.room.findUnique({ where: { id: roomId } });
  if (!room) return NextResponse.json({ message: "Room not found" }, { status: 404 });

  const updatedRoom = await prisma.room.update({
    where: { id: roomId },
    data: { status },
  });

  await prisma.roomStatusLog.create({
    data: {
      roomId,
      fromStatus: room.status,
      toStatus: status,
      reason: "Housekeeping update",
      changedBy: session.user.id,
    },
  });

  const taskStatus =
    status === "AVAILABLE" ? "COMPLETED" : status === "CLEANING" ? "IN_PROGRESS" : "PENDING";

  await prisma.housekeepingTask.create({
    data: {
      roomId,
      scheduledDate: new Date(),
      status: taskStatus,
      startedAt: status === "CLEANING" ? new Date() : null,
      completedAt: status === "AVAILABLE" ? new Date() : null,
      assignedToId: session.user.id,
      notes: `Status set to ${status}`,
    },
  });

  return NextResponse.json(updatedRoom);
}
