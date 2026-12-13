// Reports API – aggregated data for all 8 operational report types
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db/prisma";
import { getSession } from "@/lib/auth/session";
import { decryptText } from "@/lib/security/crypto";

export async function GET(req: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
  if (session.user.role === "HOUSEKEEPING") return NextResponse.json({ message: "Forbidden" }, { status: 403 });

  const { searchParams } = new URL(req.url);
  const type = searchParams.get("type") ?? "revenue";
  const from = searchParams.get("from")
    ? new Date(searchParams.get("from")!)
    : new Date(new Date().getFullYear(), new Date().getMonth(), 1);
  const toRaw = searchParams.get("to") ? new Date(searchParams.get("to")!) : new Date();
  const to = new Date(toRaw);
  to.setHours(23, 59, 59, 999);

  switch (type) {
    case "revenue": {
      const invoices = await prisma.invoice.findMany({
        where: { invoiceDate: { gte: from, lte: to }, isCancelled: false },
        select: {
          invoiceNumber: true,
          invoiceDate: true,
          guestName: true,
          taxableAmount: true,
          cgstAmount: true,
          sgstAmount: true,
          igstAmount: true,
          grandTotal: true,
          paymentStatus: true,
        },
        orderBy: { invoiceDate: "asc" },
      });

      const summary = invoices.reduce(
        (acc, inv) => ({
          totalTaxable: acc.totalTaxable + Number(inv.taxableAmount),
          totalCgst:    acc.totalCgst    + Number(inv.cgstAmount),
          totalSgst:    acc.totalSgst    + Number(inv.sgstAmount),
          totalIgst:    acc.totalIgst    + Number(inv.igstAmount),
          grandTotal:   acc.grandTotal   + Number(inv.grandTotal),
          paid:         acc.paid + (inv.paymentStatus === "PAID" ? Number(inv.grandTotal) : 0),
          pending:      acc.pending + (inv.paymentStatus !== "PAID" ? Number(inv.grandTotal) : 0),
        }),
        { totalTaxable: 0, totalCgst: 0, totalSgst: 0, totalIgst: 0, grandTotal: 0, paid: 0, pending: 0 }
      );

      return NextResponse.json({ type, from, to, summary, records: invoices });
    }

    case "gst-summary":
    case "gst_summary": {
      const invoices = await prisma.invoice.findMany({
        where: { invoiceDate: { gte: from, lte: to }, isCancelled: false },
        include: { lineItems: true },
        orderBy: { invoiceDate: "asc" },
      });

      const summary = {
        taxableAmount: invoices.reduce((s, i) => s + Number(i.taxableAmount), 0),
        cgst:          invoices.reduce((s, i) => s + Number(i.cgstAmount), 0),
        sgst:          invoices.reduce((s, i) => s + Number(i.sgstAmount), 0),
        igst:          invoices.reduce((s, i) => s + Number(i.igstAmount), 0),
        totalGst:      invoices.reduce((s, i) => s + Number(i.totalGst), 0),
        grandTotal:    invoices.reduce((s, i) => s + Number(i.grandTotal), 0),
        invoiceCount:  invoices.length,
      };

      return NextResponse.json({ type, from, to, summary, records: invoices });
    }

    case "daily-occupancy":
    case "occupancy": {
      const reservations = await prisma.reservation.findMany({
        where: {
          status: { in: ["CHECKED_IN", "CHECKED_OUT", "CONFIRMED"] },
          checkInDate:  { lte: to },
          checkOutDate: { gte: from },
        },
        include: {
          room: { include: { roomType: true } },
          guest: { select: { name: true, mobile: true } },
        },
        orderBy: { checkInDate: "asc" },
      });

      const totalRooms = 15;
      const days = Math.max(1, Math.round((to.getTime() - from.getTime()) / 86400_000));
      const roomNights = reservations.reduce((s, r) => s + r.totalNights, 0);
      const occupancyPct = Math.min(100, Math.round((roomNights / (totalRooms * days)) * 100));

      return NextResponse.json({
        type,
        from,
        to,
        summary: { occupancyPct, totalRooms, roomNights, days, bookings: reservations.length },
        records: reservations,
      });
    }

    case "arrivals-departures": {
      const reservations = await prisma.reservation.findMany({
        where: {
          OR: [
            { checkInDate:  { gte: from, lte: to } },
            { checkOutDate: { gte: from, lte: to } },
          ],
        },
        include: {
          guest: { select: { name: true, mobile: true } },
          room: { select: { number: true, floor: true } },
        },
        orderBy: { checkInDate: "asc" },
      });
      return NextResponse.json({
        type,
        from,
        to,
        summary: {
          arrivals: reservations.filter((r) => r.checkInDate >= from && r.checkInDate <= to).length,
          departures: reservations.filter((r) => r.checkOutDate >= from && r.checkOutDate <= to).length,
        },
        records: reservations,
      });
    }

    case "guest-register":
    case "guest_register": {
      const reservations = await prisma.reservation.findMany({
        where: { checkInDate: { gte: from, lte: to } },
        include: {
          guest: true,
          room: { select: { number: true, floor: true } },
        },
        orderBy: { checkInDate: "asc" },
      });
      return NextResponse.json({
        type,
        from,
        to,
        summary: { totalEntries: reservations.length },
        records: reservations.map((r) => ({
          ...r,
          guest: {
            ...r.guest,
            passportNumber: decryptText(r.guest.passportNumber),
            visaNumber: decryptText(r.guest.visaNumber),
          },
        })),
      });
    }

    case "payment-collection": {
      const payments = await prisma.payment.findMany({
        where: { paidAt: { gte: from, lte: to } },
        include: {
          invoice: { select: { invoiceNumber: true, guestName: true } },
        },
        orderBy: { paidAt: "desc" },
      });
      const byMode: Record<string, number> = {};
      for (const p of payments) {
        const amt = p.isRefund ? -Number(p.amount) : Number(p.amount);
        byMode[p.mode] = (byMode[p.mode] ?? 0) + amt;
      }
      return NextResponse.json({
        type,
        from,
        to,
        summary: {
          totalCollected: payments.reduce((s, p) => s + (p.isRefund ? -Number(p.amount) : Number(p.amount)), 0),
          transactions: payments.length,
          ...byMode,
        },
        records: payments,
      });
    }

    case "outstanding": {
      const invoices = await prisma.invoice.findMany({
        where: { paymentStatus: { in: ["PENDING", "PARTIAL"] }, isCancelled: false },
        include: {
          reservation: {
            include: {
              guest: { select: { name: true, mobile: true } },
              room: { select: { number: true } },
            },
          },
          payments: true,
        },
        orderBy: { invoiceDate: "asc" },
      });
      return NextResponse.json({
        type,
        summary: {
          pendingInvoices: invoices.length,
          totalOutstanding: invoices.reduce((s, i) => {
            const paid = i.payments.reduce((ps, p) => ps + Number(p.amount), 0);
            return s + Math.max(0, Number(i.grandTotal) - paid);
          }, 0),
        },
        records: invoices,
      });
    }

    case "inventory-valuation":
    case "inventory": {
      const items = await prisma.inventoryItem.findMany({
        where: { isActive: true },
        orderBy: { name: "asc" },
      });
      const lowStock = items.filter((i) => Number(i.currentStock) <= Number(i.reorderLevel));
      const totalValue = items.reduce(
        (s, i) => s + Number(i.currentStock) * Number(i.costPerUnit),
        0
      );
      return NextResponse.json({
        type,
        summary: {
          totalItems: items.length,
          lowStockCount: lowStock.length,
          totalValuation: Math.round(totalValue * 100) / 100,
        },
        records: items,
        lowStock,
      });
    }

    default:
      return NextResponse.json({ message: `Unknown report type: ${type}` }, { status: 400 });
  }
}
