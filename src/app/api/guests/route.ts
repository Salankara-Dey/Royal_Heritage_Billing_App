// Guests API: GET /api/guests, POST /api/guests
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db/prisma";
import { getSession } from "@/lib/auth/session";
import { GuestSchema } from "@/lib/validators/schemas";
import { encryptText } from "@/lib/security/crypto";

export async function GET(req: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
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
            { name:   { contains: q } },
            { mobile: { contains: q } },
            { email:  { contains: q } },
          ]
        : undefined,
    },
    select: {
      id: true,
      name: true,
      mobile: true,
      email: true,
      address: true,
      city: true,
      state: true,
      pincode: true,
      nationality: true,
      guestType: true,
      idType: true,
      consentGiven: true,
      createdAt: true,
      reservations: {
        select: { checkInDate: true },
        orderBy: { checkInDate: "desc" },
        take: 1,
      },
      _count: { select: { reservations: true } },
    },
    orderBy: { createdAt: "desc" },
    take: 100,
  });

  return NextResponse.json(
    guests.map((g) => ({
      ...g,
      totalStays: g._count.reservations,
      lastStay: g.reservations[0]?.checkInDate ?? null,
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
    body = GuestSchema.parse(await req.json());
  } catch (e: any) {
    return NextResponse.json({ message: e.errors?.[0]?.message ?? "Validation error" }, { status: 400 });
  }

  // Mask Aadhaar automatically if someone enters 12 digits
  if (body.idType === "AADHAAR" && body.idNumberMasked && body.idNumberMasked.length > 4) {
    body.idNumberMasked = `XXXX-XXXX-${body.idNumberMasked.replace(/\D/g, "").slice(-4)}`;
  }

  // AES-256-GCM encrypt sensitive Form C / identity fields at rest
  if (body.passportNumber) body.passportNumber = encryptText(body.passportNumber);
  if (body.visaNumber) body.visaNumber = encryptText(body.visaNumber);
  if (body.idDocumentKey) body.idDocumentKey = encryptText(body.idDocumentKey);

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
