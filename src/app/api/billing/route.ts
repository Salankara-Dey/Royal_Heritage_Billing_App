// Billing API: GET /api/billing (invoices list + unbilled stays), POST /api/billing (generate invoice)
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

  const [invoices, unbilledReservations, creditNotes] = await Promise.all([
    prisma.invoice.findMany({
      where: {
        ...(status && status !== "ALL" ? { paymentStatus: status } : {}),
        ...(from || to
          ? {
              invoiceDate: {
                ...(from ? { gte: new Date(from) } : {}),
                ...(to   ? { lte: new Date(to)   } : {}),
              },
            }
          : {}),
      },
      include: {
        lineItems: { orderBy: { slNo: "asc" } },
        payments: { orderBy: { paidAt: "desc" } },
        creditNotes: true,
        reservation: {
          include: {
            guest: true,
            room: { include: { roomType: true } },
          },
        },
      },
      orderBy: { createdAt: "desc" },
      take: 200,
    }),
    prisma.reservation.findMany({
      where: {
        invoice: null,
        status: { in: ["CHECKED_IN", "CHECKED_OUT", "CONFIRMED"] },
      },
      include: {
        guest: { select: { name: true, mobile: true } },
        room: { include: { roomType: true } },
        charges: true,
      },
      orderBy: { checkInDate: "desc" },
    }),
    prisma.creditNote.findMany({
      include: {
        invoice: { select: { invoiceNumber: true, guestName: true } },
      },
      orderBy: { issuedAt: "desc" },
      take: 100,
    }),
  ]);

  return NextResponse.json({ invoices, unbilledReservations, creditNotes });
}

export async function POST(req: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
  if (session.user.role === "HOUSEKEEPING" || session.user.role === "ACCOUNTANT") {
    return NextResponse.json({ message: "Forbidden" }, { status: 403 });
  }

  const body = await req.json();
  const { reservationId, placeOfSupply, reverseCharge } = body;

  if (!reservationId) {
    return NextResponse.json({ message: "reservationId required" }, { status: 400 });
  }

  const existing = await prisma.invoice.findUnique({ where: { reservationId } });
  if (existing) {
    return NextResponse.json(
      { message: "Invoice already issued for this reservation", invoice: existing },
      { status: 409 }
    );
  }

  const reservation = await prisma.reservation.findUnique({
    where: { id: reservationId },
    include: { guest: true, room: { include: { roomType: true } }, charges: true },
  });
  if (!reservation) return NextResponse.json({ message: "Reservation not found" }, { status: 404 });

  const hotelStateSetting = await prisma.setting.findUnique({ where: { key: "hotel_state" } });
  const hotelState = hotelStateSetting?.value ?? process.env.HOTEL_STATE ?? "Odisha";
  const supplyState = placeOfSupply || reservation.guest.state || hotelState;
  const isInterState = supplyState.trim().toLowerCase() !== hotelState.trim().toLowerCase();

  const lines: Array<{
    slNo: number; description: string; quantity: number;
    unitRate: number; amount: number; gstRatePercent: number;
    cgst: number; sgst: number; igst: number;
  }> = [];

  let slNo = 1;
  const nights  = reservation.totalNights;
  const rate    = Number(reservation.ratePerNight);
  const roomAmt = nights * rate;
  const roomGstRate = Number(reservation.room.roomType.gstRatePercent);
  const roomGst = computeGst(roomAmt, roomGstRate, isInterState);

  lines.push({
    slNo:           slNo++,
    description:    `${reservation.room.roomType.name} (${nights} Night${nights > 1 ? "s" : ""})`,
    quantity:       nights,
    unitRate:       rate,
    amount:         roomAmt,
    gstRatePercent: roomGstRate,
    cgst:           roomGst.cgstAmount,
    sgst:           roomGst.sgstAmount,
    igst:           roomGst.igstAmount,
  });

  for (const charge of reservation.charges) {
    const amt = Math.max(0, Number(charge.amount) - Number(charge.discountAmount));
    const chargeGstRate = Number(charge.gstRatePercent);
    const gst = computeGst(amt, chargeGstRate, isInterState);
    lines.push({
      slNo:           slNo++,
      description:    charge.description,
      quantity:       Number(charge.quantity),
      unitRate:       Number(charge.unitRate),
      amount:         amt,
      gstRatePercent: chargeGstRate,
      cgst:           gst.cgstAmount,
      sgst:           gst.sgstAmount,
      igst:           gst.igstAmount,
    });
  }

  const taxableAmount = Math.round(lines.reduce((s, l) => s + l.amount, 0) * 100) / 100;
  const cgstAmount    = Math.round(lines.reduce((s, l) => s + l.cgst, 0) * 100) / 100;
  const sgstAmount    = Math.round(lines.reduce((s, l) => s + l.sgst, 0) * 100) / 100;
  const igstAmount    = Math.round(lines.reduce((s, l) => s + l.igst, 0) * 100) / 100;
  const totalGst      = Math.round((cgstAmount + sgstAmount + igstAmount) * 100) / 100;
  const rawTotal      = taxableAmount + totalGst;
  const grandTotal    = Math.round(rawTotal);
  const roundingAmount = Math.round((grandTotal - rawTotal) * 100) / 100;

  const fy = financialYear();
  const lastInvoice = await prisma.invoice.findFirst({
    where: { financialYear: fy },
    orderBy: { sequenceNumber: "desc" },
  });
  const seq = (lastInvoice?.sequenceNumber ?? 1131) + 1;

  const advancePaid = Number(reservation.advanceAmount ?? 0);
  const initialPaymentStatus =
    advancePaid >= grandTotal ? "PAID" : advancePaid > 0 ? "PARTIAL" : "PENDING";

  const invoice = await prisma.invoice.create({
    data: {
      invoiceNumber:  buildInvoiceNumber(fy, seq),
      financialYear:  fy,
      sequenceNumber: seq,
      reservationId,
      invoiceType:    "ACCOMMODATION",
      placeOfSupply:  supplyState,
      reverseCharge:  Boolean(reverseCharge),
      guestName:      reservation.guest.name,
      guestMobile:    reservation.guest.mobile,
      guestAddress:   [reservation.guest.address, reservation.guest.city, reservation.guest.state].filter(Boolean).join(", "),
      guestGstin:     reservation.guest.gstin || null,
      taxableAmount,
      cgstAmount,
      sgstAmount,
      igstAmount,
      totalGst,
      grandTotal,
      roundingAmount,
      amountInWords:  amountInWords(grandTotal),
      paymentStatus:  initialPaymentStatus,
      createdById:    session.user.id,
      lineItems: {
        create: lines,
      },
      ...(advancePaid > 0
        ? {
            payments: {
              create: {
                reservationId,
                amount: advancePaid,
                mode: "ADVANCE_ADJUSTMENT",
                collectedBy: session.user.id,
                notes: "Advance deposit adjusted at invoice generation",
              },
            },
          }
        : {}),
    },
    include: {
      lineItems: true,
      payments: true,
      reservation: {
        include: { guest: true, room: { include: { roomType: true } } },
      },
    },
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
