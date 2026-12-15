import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db/prisma";
import { getSession } from "@/lib/auth/session";
import { PaymentSchema } from "@/lib/validators/schemas";
import { amountInWords, financialYear } from "@/lib/utils/gst";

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
  const invoice = await prisma.invoice.findUnique({
    where: { id },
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
  });

  if (!invoice) return NextResponse.json({ message: "Invoice not found" }, { status: 404 });
  return NextResponse.json(invoice);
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
  const body = await req.json();

  const existing = await prisma.invoice.findUnique({ where: { id } });
  if (!existing) return NextResponse.json({ message: "Invoice not found" }, { status: 404 });

  const rawLines = Array.isArray(body.lineItems) ? body.lineItems : null;
  if (rawLines && rawLines.length === 0) {
    return NextResponse.json({ message: "Invoice must have at least one line item" }, { status: 400 });
  }

  const preparedLines = rawLines
    ? rawLines.map((l: any, idx: number) => ({
        slNo: idx + 1,
        description: String(l.description || "Item"),
        quantity: Number(l.quantity ?? 1),
        unitRate: Number(l.unitRate ?? 0),
        amount: Number(l.amount ?? Number(l.quantity ?? 1) * Number(l.unitRate ?? 0)),
        gstRatePercent: Number(l.gstRatePercent ?? 5),
        cgst: Number(l.cgst ?? 0),
        sgst: Number(l.sgst ?? 0),
        igst: Number(l.igst ?? 0),
      }))
    : null;

  const taxableAmount =
    body.taxableAmount !== undefined
      ? Number(body.taxableAmount)
      : preparedLines
      ? preparedLines.reduce((s: number, l: any) => s + l.amount, 0)
      : Number(existing.taxableAmount);

  const cgstAmount =
    body.cgstAmount !== undefined ? Number(body.cgstAmount) : Number(existing.cgstAmount);
  const sgstAmount =
    body.sgstAmount !== undefined ? Number(body.sgstAmount) : Number(existing.sgstAmount);
  const igstAmount =
    body.igstAmount !== undefined ? Number(body.igstAmount) : Number(existing.igstAmount);
  const totalGst =
    body.totalGst !== undefined
      ? Number(body.totalGst)
      : Math.round((cgstAmount + sgstAmount + igstAmount) * 100) / 100;
  const grandTotal =
    body.grandTotal !== undefined
      ? Number(body.grandTotal)
      : Math.round((taxableAmount + totalGst) * 100) / 100;

  const updated = await prisma.$transaction(async (tx) => {
    if (preparedLines) {
      await tx.invoiceLine.deleteMany({ where: { invoiceId: id } });
    }

    return tx.invoice.update({
      where: { id },
      data: {
        invoiceNumber: body.invoiceNumber?.trim() || existing.invoiceNumber,
        invoiceDate: body.invoiceDate ? new Date(body.invoiceDate) : existing.invoiceDate,
        invoiceType: body.invoiceType ?? existing.invoiceType,
        placeOfSupply: body.placeOfSupply ?? existing.placeOfSupply,
        reverseCharge:
          body.reverseCharge !== undefined ? Boolean(body.reverseCharge) : existing.reverseCharge,
        guestName: body.guestName ?? existing.guestName,
        guestMobile: body.guestMobile ?? existing.guestMobile,
        guestAddress: body.guestAddress !== undefined ? body.guestAddress : existing.guestAddress,
        guestGstin: body.guestGstin !== undefined ? body.guestGstin || null : existing.guestGstin,
        stayDetailsJson:
          body.stayDetails !== undefined
            ? JSON.stringify(body.stayDetails)
            : existing.stayDetailsJson,
        paymentDetailsJson:
          body.paymentDetails !== undefined
            ? JSON.stringify(body.paymentDetails)
            : existing.paymentDetailsJson,
        taxableAmount,
        cgstAmount,
        sgstAmount,
        igstAmount,
        totalGst,
        grandTotal,
        amountInWords: body.amountInWords?.trim() || amountInWords(grandTotal),
        paymentStatus: body.paymentStatus ?? existing.paymentStatus,
        ...(preparedLines
          ? {
              lineItems: {
                create: preparedLines,
              },
            }
          : {}),
      },
      include: {
        lineItems: { orderBy: { slNo: "asc" } },
        payments: { orderBy: { paidAt: "desc" } },
        creditNotes: true,
        reservation: {
          include: { guest: true, room: { include: { roomType: true } } },
        },
      },
    });
  });

  await prisma.auditLog.create({
    data: {
      userId: session.user.id,
      action: "INVOICE_EDITED",
      entity: "Invoice",
      entityId: id,
      meta: JSON.stringify({ invoiceNumber: updated.invoiceNumber, grandTotal }),
    },
  });

  return NextResponse.json(updated);
}

export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await getSession();
  if (!session) return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
  if (!["ADMIN", "MANAGER"].includes(session.user.role)) {
    return NextResponse.json({ message: "Only Admin or Manager can delete invoices" }, { status: 403 });
  }

  const { id } = await params;
  const existing = await prisma.invoice.findUnique({ where: { id } });
  if (!existing) return NextResponse.json({ message: "Invoice not found" }, { status: 404 });

  await prisma.$transaction(async (tx) => {
    await tx.invoiceLine.deleteMany({ where: { invoiceId: id } });
    await tx.payment.deleteMany({ where: { invoiceId: id } });
    await tx.creditNote.deleteMany({ where: { invoiceId: id } });
    await tx.invoice.delete({ where: { id } });
  });

  await prisma.auditLog.create({
    data: {
      userId: session.user.id,
      action: "INVOICE_DELETED",
      entity: "Invoice",
      entityId: id,
      meta: JSON.stringify({ invoiceNumber: existing.invoiceNumber }),
    },
  });

  return NextResponse.json({ ok: true });
}

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await getSession();
  if (!session) return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
  if (session.user.role === "HOUSEKEEPING" || session.user.role === "ACCOUNTANT") {
    return NextResponse.json({ message: "Forbidden" }, { status: 403 });
  }

  const { id } = await params;
  const body = await req.json();

  const invoice = await prisma.invoice.findUnique({
    where: { id },
    include: { payments: true },
  });
  if (!invoice) return NextResponse.json({ message: "Invoice not found" }, { status: 404 });
  if (invoice.isCancelled) {
    return NextResponse.json({ message: "Invoice is cancelled" }, { status: 400 });
  }

  if (body.action === "ISSUE_CREDIT_NOTE") {
    if (!["ADMIN", "MANAGER"].includes(session.user.role)) {
      return NextResponse.json({ message: "Only Admin or Manager can issue credit notes" }, { status: 403 });
    }
    const reason = String(body.reason ?? "").trim();
    const amount = Number(body.amount ?? 0);
    if (!reason || amount <= 0) {
      return NextResponse.json({ message: "Valid reason and positive amount required" }, { status: 400 });
    }

    const fy = financialYear();
    const cnCount = await prisma.creditNote.count();
    const creditNoteNumber = `CN/${fy}/${String(cnCount + 1).padStart(3, "0")}`;

    const cn = await prisma.creditNote.create({
      data: {
        creditNoteNumber,
        invoiceId: id,
        reason,
        amount,
        issuedBy: session.user.id,
      },
    });

    await prisma.invoice.update({
      where: { id },
      data: { paymentStatus: "REFUNDED" },
    });

    await prisma.auditLog.create({
      data: {
        userId: session.user.id,
        action: "CREDIT_NOTE_ISSUED",
        entity: "CreditNote",
        entityId: cn.id,
        meta: JSON.stringify({ creditNoteNumber, invoiceNumber: invoice.invoiceNumber, amount }),
      },
    });

    return NextResponse.json(cn, { status: 201 });
  }

  let parsed;
  try {
    parsed = PaymentSchema.parse({ ...body, invoiceId: id });
  } catch (e: any) {
    return NextResponse.json({ message: e.errors?.[0]?.message ?? "Invalid payment" }, { status: 400 });
  }

  const alreadyPaid = invoice.payments.reduce(
    (s, p) => s + (p.isRefund ? -Number(p.amount) : Number(p.amount)),
    0
  );
  const newPaidTotal = alreadyPaid + parsed.amount;
  const grandTotal = Number(invoice.grandTotal);

  if (newPaidTotal > grandTotal + 1) {
    return NextResponse.json(
      { message: `Payment exceeds remaining balance (₹${Math.max(0, grandTotal - alreadyPaid)})` },
      { status: 400 }
    );
  }

  const payment = await prisma.payment.create({
    data: {
      invoiceId: id,
      reservationId: invoice.reservationId,
      amount: parsed.amount,
      mode: parsed.mode,
      transactionId: parsed.transactionId ?? null,
      bankReference: parsed.bankReference ?? null,
      notes: parsed.notes ?? null,
      collectedBy: session.user.id,
    },
  });

  const nextStatus = newPaidTotal >= grandTotal ? "PAID" : "PARTIAL";
  await prisma.invoice.update({
    where: { id },
    data: { paymentStatus: nextStatus },
  });

  await prisma.auditLog.create({
    data: {
      userId: session.user.id,
      action: "PAYMENT_RECORDED",
      entity: "Payment",
      entityId: payment.id,
      meta: JSON.stringify({
        invoiceNumber: invoice.invoiceNumber,
        amount: parsed.amount,
        mode: parsed.mode,
        status: nextStatus,
      }),
    },
  });

  return NextResponse.json({ payment, paymentStatus: nextStatus }, { status: 201 });
}
