// Guests API: GET /api/guests, POST /api/guests
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db/prisma";
import { getSession } from "@/lib/auth/session";
import { GuestSchema } from "@/lib/validators/schemas";

export async function GET(req: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
  // Housekeeping cannot view guest data
  if (session.user.role === "HOUSEKEEPING") {
    return NextResponse.json({ message: "Forbidden" }, { status: 403 });
  }

  const { searchParams } = new URL(req.url);
  const q = searchParams.get("q") ?? "";

  const guests = await prisma.guest.findMany({
    where: {
      isActive: true,
      OR: q
        ? [
            { name:   { contains: q, mode: "insensitive" } },
            { mobile: { contains: q } },
            { email:  { contains: q, mode: "insensitive" } },
          ]
        : undefined,
    },
    select: {
      id: true, name: true, mobile: true, email: true,
      nationality: true, guestType: true, idType: true,
      // Do NOT return idNumberMasked or idDocumentKey to listing endpoints
      createdAt: true,
    },
    orderBy: { name: "asc" },
    take: 100,
  });

  return NextResponse.json(guests);
}

export async function POST(req: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
  if (session.user.role === "HOUSEKEEPING" || session.user.role === "ACCOUNTANT") {
    return NextResponse.json({ message: "Forbidden" }, { status: 403 });
  }

  let body: any;
  try {
    body = GuestSchema.parse(await req.json());
  } catch (e: any) {
    return NextResponse.json({ message: e.errors }, { status: 400 });
  }

  // Collect consent timestamp
  if (body.consentGiven) {
    body.consentAt = new Date();
  }

  const guest = await prisma.guest.create({ data: body });

  await prisma.auditLog.create({
    data: {
      userId:   session.user.id,
      action:   "CREATE",
      entity:   "Guest",
      entityId: guest.id,
    },
  });

  return NextResponse.json(guest, { status: 201 });
}
