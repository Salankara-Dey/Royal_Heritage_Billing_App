import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db/prisma";
import { getSession } from "@/lib/auth/session";
import { GuestSchema } from "@/lib/validators/schemas";
import { encryptText, decryptText } from "@/lib/security/crypto";

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await getSession();
  if (!session) return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
  if (session.user.role === "HOUSEKEEPING") {
    return NextResponse.json({ message: "Forbidden" }, { status: 403 });
  }

  const { id } = await params;
  const guest = await prisma.guest.findUnique({
    where: { id },
    include: {
      reservations: {
        include: {
          room: { include: { roomType: true } },
          invoice: { select: { id: true, invoiceNumber: true, grandTotal: true, paymentStatus: true } },
        },
        orderBy: { checkInDate: "desc" },
      },
    },
  });

  if (!guest || !guest.isActive) {
    return NextResponse.json({ message: "Guest not found" }, { status: 404 });
  }

  return NextResponse.json({
    ...guest,
    passportNumber: decryptText(guest.passportNumber),
    visaNumber: decryptText(guest.visaNumber),
    idDocumentKey: decryptText(guest.idDocumentKey),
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
  let body: any;
  try {
    body = GuestSchema.partial().parse(await req.json());
  } catch (e: any) {
    return NextResponse.json({ message: e.errors?.[0]?.message ?? "Validation error" }, { status: 400 });
  }

  if (body.idType === "AADHAAR" && body.idNumberMasked && body.idNumberMasked.length > 4) {
    body.idNumberMasked = `XXXX-XXXX-${body.idNumberMasked.replace(/\D/g, "").slice(-4)}`;
  }
  if (body.passportNumber) body.passportNumber = encryptText(body.passportNumber);
  if (body.visaNumber) body.visaNumber = encryptText(body.visaNumber);
  if (body.consentGiven) {
    body.consentAt = new Date();
  }

  const guest = await prisma.guest.update({
    where: { id },
    data: body,
  });

  await prisma.auditLog.create({
    data: {
      userId: session.user.id,
      action: "UPDATE",
      entity: "Guest",
      entityId: id,
    },
  });

  return NextResponse.json(guest);
}
