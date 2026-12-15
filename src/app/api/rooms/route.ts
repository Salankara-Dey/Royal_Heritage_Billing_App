// Rooms API: GET /api/rooms, POST /api/rooms
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db/prisma";
import { getSession } from "@/lib/auth/session";
import { RoomSchema } from "@/lib/validators/schemas";
import { getRoomsData } from "@/lib/data/hms";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ message: "Unauthorized" }, { status: 401 });

  const { searchParams } = new URL(req.url);
  const floorRaw = searchParams.get("floor");
  const status = searchParams.get("status") || undefined;

  const rooms = await getRoomsData({
    floor: floorRaw ? parseInt(floorRaw, 10) : undefined,
    status,
  });

  return NextResponse.json(rooms);
}

export async function POST(req: NextRequest) {
  const session = await getSession();
  if (!session || !["ADMIN", "MANAGER"].includes(session.user.role)) {
    return NextResponse.json({ message: "Forbidden" }, { status: 403 });
  }

  let body: any;
  try {
    body = RoomSchema.parse(await req.json());
  } catch (e: any) {
    return NextResponse.json({ message: e.errors }, { status: 400 });
  }

  const room = await prisma.room.create({ data: body });
  return NextResponse.json(room, { status: 201 });
}
