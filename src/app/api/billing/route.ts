// Billing API: GET /api/billing (invoices + unbilled stays), POST /api/billing (from reservation or custom)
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
  const { reservationId, placeOfSupply, reverseCharge, customInvoice } = body;

  const fy = financialYear();
  const lastInvoice = await prisma.invoice.findFirst({
    where: { financialYear: fy },
    orderBy: { sequenceNumber: "desc" },
  });
  const seq = (lastInvoice?.sequenceNumber ?? 111) + 1;

  // ── Standalone / Custom Editable Invoice ──────────────────────────────────
  if (customInvoice) {
    const rawLines = Array.isArray(customInvoice.lineItems) ? customInvoice.lineItems : [];
    if (rawLines.length === 0) {
      return NextResponse.json({ message: "Add at least one line item" }, { status: 400 });
    }

    const lines = rawLines.map((l: any, idx: number) => {
      const qty = Number(l.quantity ?? 1);
      const rate = Number(l.unitRate ?? 0);
      const amount = l.amount !== undefined ? Number(l.amount) : Math.round(qty * rate * 100) / 100;
      const gstRate = Number(l.gstRatePercent ?? 5);
      const isInter = Boolean(customInvoice.isInterState);
      const gst = computeGst(amount, gstRate, isInter);
      return {
        slNo: idx + 1,
        description: String(l.description || "Room Tariff"),
        quantity: qty,
        unitRate: rate,
        amount,
        gstRatePercent: gstRate,
        cgst: gst.cgstAmount,
        sgst: gst.sgstAmount,
        igst: gst.igstAmount,
      };
    });

    const taxableAmount = customInvoice.taxableAmount !== undefined
      ? Number(customInvoice.taxableAmount)
      : Math.round(lines.reduce((s: number, l: any) => s + l.amount, 0) * 100) / 100;
    const cgstAmount = customInvoice.cgstAmount !== undefined
      ? Number(customInvoice.cgstAmount)
      : Math.round(lines.reduce((s: number, l: any) => s + l.cgst, 0) * 100) / 100;
    const sgstAmount = customInvoice.sgstAmount !== undefined
      ? Number(customInvoice.sgstAmount)
      : Math.round(lines.reduce((s: number, l: any) => s + l.sgst, 0) * 100) / 100;
    const igstAmount = customInvoice.igstAmount !== undefined
      ? Number(customInvoice.igstAmount)
      : Math.round(lines.reduce((s: number, l: any) => s + l.igst, 0) * 100) / 100;
    const totalGst = Math.round((cgstAmount + sgstAmount + igstAmount) * 100) / 100;
    const grandTotal = customInvoice.grandTotal !== undefined
      ? Number(customInvoice.grandTotal)
      : Math.round((taxableAmount + totalGst) * 100) / 100;

    const invoice = await prisma.invoice.create({
      data: {
        invoiceNumber: customInvoice.invoiceNumber?.trim() || buildInvoiceNumber(fy, seq),
        financialYear: fy,
        sequenceNumber: seq,
        invoiceDate: customInvoice.invoiceDate ? new Date(customInvoice.invoiceDate) : new Date(),
        invoiceType: customInvoice.invoiceType || "Accommodation Invoice",
        placeOfSupply: customInvoice.placeOfSupply || "Odisha",
        reverseCharge: Boolean(customInvoice.reverseCharge),
        guestName: customInvoice.guestName || "Guest",
        guestMobile: customInvoice.guestMobile || "",
        guestAddress: customInvoice.guestAddress || "",
        guestGstin: customInvoice.guestGstin || null,
        stayDetailsJson: customInvoice.stayDetails ? JSON.stringify(customInvoice.stayDetails) : null,
        paymentDetailsJson: customInvoice.paymentDetails ? JSON.stringify(customInvoice.paymentDetails) : null,
        taxableAmount,
        cgstAmount,
        sgstAmount,
        igstAmount,
        totalGst,
        grandTotal,
        amountInWords: customInvoice.amountInWords?.trim() || amountInWords(grandTotal),
        paymentStatus: customInvoice.paymentStatus || "PENDING",
        createdById: session.user.id,
        lineItems: { create: lines },
      },
      include: {
        lineItems: { orderBy: { slNo: "asc" } },
        payments: true,
        reservation: { include: { guest: true, room: { include: { roomType: true } } } },
      },
    });

    await prisma.auditLog.create({
      data: {
        userId: session.user.id,
        action: "CUSTOM_INVOICE_ISSUED",
        entity: "Invoice",
        entityId: invoice.id,
        meta: JSON.stringify({ invoiceNumber: invoice.invoiceNumber, grandTotal }),
      },
    });

    return NextResponse.json(invoice, { status: 201 });
  }

  // ── Reservation-Linked Auto-Generated Invoice ─────────────────────────────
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
    description:    "Room Tariff",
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

  const advancePaid = Number(reservation.advanceAmount ?? 0);
  const initialPaymentStatus =
    advancePaid >= grandTotal ? "PAID" : advancePaid > 0 ? "PARTIAL" : "PENDING";

  const staySnapshot = {
    checkInDate: reservation.checkInDate.toISOString().slice(0, 10),
    checkOutDate: reservation.checkOutDate.toISOString().slice(0, 10),
    totalStay: `${nights} Night${nights > 1 ? "s" : ""}`,
    roomNo: reservation.room.number,
    roomType: reservation.room.roomType.name,
    numGuests: String(reservation.numGuests),
    bookingRef: reservation.bookingRef,
  };

  const invoice = await prisma.invoice.create({
    data: {
      invoiceNumber:  buildInvoiceNumber(fy, seq),
      financialYear:  fy,
      sequenceNumber: seq,
      reservationId,
      invoiceType:    "Accommodation Invoice",
      placeOfSupply:  supplyState,
      reverseCharge:  Boolean(reverseCharge),
      guestName:      reservation.guest.name,
      guestMobile:    reservation.guest.mobile,
      guestAddress:   [reservation.guest.address, reservation.guest.city, reservation.guest.state].filter(Boolean).join(", "),
      guestGstin:     reservation.guest.gstin || null,
      stayDetailsJson: JSON.stringify(staySnapshot),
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
