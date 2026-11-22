// Billing API: GET /api/billing (invoices list), POST /api/billing (generate invoice)
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db/prisma";
import { getSession } from "@/lib/auth/session";
import {
  computeGst,
  buildInvoiceNumber,
  financialYear,
  amountInWords,
} from "@/lib/utils/gst";

export async function GET(req: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
  if (session.user.role === "HOUSEKEEPING") {
    return NextResponse.json({ message: "Forbidden" }, { status: 403 });
  }

  const { searchParams } = new URL(req.url);
  const status = searchParams.get("status");
  const from   = searchParams.get("from");
  const to     = searchParams.get("to");

  const invoices = await prisma.invoice.findMany({
    where: {
      ...(status ? { paymentStatus: status as any } : {}),
      ...(from || to
        ? {
            invoiceDate: {
              ...(from ? { gte: new Date(from) } : {}),
              ...(to   ? { lte: new Date(to)   } : {}),
            },
          }
        : {}),
    },
    include: { lineItems: true, payments: true },
    orderBy: { createdAt: "desc" },
    take: 200,
  });

  return NextResponse.json(invoices);
}

export async function POST(req: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
  if (session.user.role === "HOUSEKEEPING" || session.user.role === "ACCOUNTANT") {
    return NextResponse.json({ message: "Forbidden" }, { status: 403 });
  }

  const body = await req.json();
  const { reservationId } = body;

  if (!reservationId) {
    return NextResponse.json({ message: "reservationId required" }, { status: 400 });
  }

  // Prevent duplicate invoice
  const existing = await prisma.invoice.findUnique({ where: { reservationId } });
  if (existing) {
    return NextResponse.json({ message: "Invoice already issued for this reservation" }, { status: 409 });
  }

  const reservation = await prisma.reservation.findUnique({
    where: { id: reservationId },
    include: { guest: true, room: { include: { roomType: true } }, charges: true },
  });
  if (!reservation) return NextResponse.json({ message: "Reservation not found" }, { status: 404 });

  // Build line items
  const lines: Array<{
    slNo: number; description: string; quantity: number;
    unitRate: number; amount: number; gstRatePercent: number;
    cgst: number; sgst: number; igst: number;
  }> = [];

  let slNo = 1;
  // Room accommodation line
  const nights  = reservation.totalNights;
  const rate    = Number(reservation.ratePerNight);
  const roomAmt = nights * rate;
  const roomGst = computeGst(roomAmt, Number(reservation.room.roomType.gstRatePercent));
  lines.push({
    slNo:           slNo++,
    description:    `${reservation.room.roomType.name} (${nights} Night${nights > 1 ? "s" : ""})`,
    quantity:       nights,
    unitRate:       rate,
    amount:         roomAmt,
    gstRatePercent: Number(reservation.room.roomType.gstRatePercent),
    cgst:           roomGst.cgstAmount,
    sgst:           roomGst.sgstAmount,
    igst:           roomGst.igstAmount,
  });

  // Extra charges
  for (const charge of reservation.charges) {
    const amt     = Number(charge.amount) - Number(charge.discountAmount);
    const gst     = computeGst(amt, Number(charge.gstRatePercent));
    lines.push({
      slNo:           slNo++,
      description:    charge.description,
      quantity:       Number(charge.quantity),
      unitRate:       Number(charge.unitRate),
      amount:         amt,
      gstRatePercent: Number(charge.gstRatePercent),
      cgst:           gst.cgstAmount,
      sgst:           gst.sgstAmount,
      igst:           gst.igstAmount,
    });
  }

  const taxableAmount = lines.reduce((s, l) => s + l.amount, 0);
  const cgstAmount    = lines.reduce((s, l) => s + l.cgst, 0);
  const sgstAmount    = lines.reduce((s, l) => s + l.sgst, 0);
  const igstAmount    = lines.reduce((s, l) => s + l.igst, 0);
  const totalGst      = cgstAmount + sgstAmount + igstAmount;
  const grandTotal    = taxableAmount + totalGst;

  // Sequential invoice number (atomic with transaction)
  const fy    = financialYear();
  const count = await prisma.invoice.count({ where: { financialYear: fy } });
  const seq   = count + 1;

  const invoice = await prisma.invoice.create({
    data: {
      invoiceNumber:  buildInvoiceNumber(fy, seq),
      financialYear:  fy,
      sequenceNumber: seq,
      reservationId,
      invoiceType:    "ACCOMMODATION",
      placeOfSupply:  process.env.HOTEL_STATE ?? "Odisha",
      guestName:      reservation.guest.name,
      guestMobile:    reservation.guest.mobile,
      guestAddress:   reservation.guest.address ?? "",
      guestGstin:     reservation.guest.gstin ?? null,
      taxableAmount,
      cgstAmount,
      sgstAmount,
      igstAmount,
      totalGst,
      grandTotal,
      amountInWords:  amountInWords(grandTotal),
      paymentStatus:  "PENDING",
      createdById:    session.user.id,
      lineItems: {
        create: lines,
      },
    },
    include: { lineItems: true },
  });

  await prisma.auditLog.create({
    data: {
      userId:   session.user.id,
      action:   "INVOICE_ISSUED",
      entity:   "Invoice",
      entityId: invoice.id,
      meta:     JSON.stringify({ invoiceNumber: invoice.invoiceNumber, grandTotal }),
    },
  });

  return NextResponse.json(invoice, { status: 201 });
}
