// Housekeeping API: GET /api/housekeeping, PATCH /api/housekeeping/:id
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db/prisma";
import { getSession } from "@/lib/auth/session";

export async function GET(req: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
  // Accountant cannot see housekeeping
  if (session.user.role === "ACCOUNTANT") return NextResponse.json({ message: "Forbidden" }, { status: 403 });

  const { searchParams } = new URL(req.url);
  const dateStr = searchParams.get("date") ?? new Date().toISOString().slice(0, 10);
  const date    = new Date(dateStr);

  const tasks = await prisma.housekeepingTask.findMany({
    where: { scheduledDate: { gte: date, lt: new Date(date.getTime() + 86400_000) } },
    include: { assignedTo: { select: { id: true, name: true } } },
    orderBy: { roomId: "asc" },
  });

  // Also fetch current room statuses
  const rooms = await prisma.room.findMany({
    where: { isActive: true },
    include: { roomType: true },
    orderBy: [{ floor: "asc" }, { number: "asc" }],
  });

  return NextResponse.json({ tasks, rooms });
}

export async function POST(req: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ message: "Unauthorized" }, { status: 401 });

  const body = await req.json();
  const { roomId, scheduledDate, assignedToId, notes } = body;

  if (!roomId || !scheduledDate) {
    return NextResponse.json({ message: "roomId and scheduledDate required" }, { status: 400 });
  }

  const task = await prisma.housekeepingTask.create({
    data: {
      roomId,
      scheduledDate: new Date(scheduledDate),
      assignedToId,
      notes,
      status: "PENDING",
    },
  });

  return NextResponse.json(task, { status: 201 });
}
