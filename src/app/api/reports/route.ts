// Reports API – aggregated data for all report types
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db/prisma";
import { getSession } from "@/lib/auth/session";

export async function GET(req: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
  if (session.user.role === "HOUSEKEEPING") return NextResponse.json({ message: "Forbidden" }, { status: 403 });

  const { searchParams } = new URL(req.url);
  const type  = searchParams.get("type") ?? "revenue";
  const from  = searchParams.get("from") ? new Date(searchParams.get("from")!) : new Date(new Date().getFullYear(), new Date().getMonth(), 1);
  const to    = searchParams.get("to")   ? new Date(searchParams.get("to")!)   : new Date();

  switch (type) {
    // ── Revenue Report ──────────────────────────────────────────────────────
    case "revenue": {
      const invoices = await prisma.invoice.findMany({
        where: { invoiceDate: { gte: from, lte: to }, isCancelled: false },
        select: {
          invoiceDate: true,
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

    // ── GST Summary (for CA / filing) ───────────────────────────────────────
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

    // ── Occupancy Report ────────────────────────────────────────────────────
    case "occupancy": {
      const reservations = await prisma.reservation.findMany({
        where: {
          status: { in: ["CHECKED_IN", "CHECKED_OUT"] },
          checkInDate:  { lte: to },
          checkOutDate: { gte: from },
        },
        include: {
          room: { include: { roomType: true } },
          guest: { select: { name: true } },
        },
        orderBy: { checkInDate: "asc" },
      });

      const totalRooms = 15;
      const days = Math.max(1, Math.round((to.getTime() - from.getTime()) / 86400_000));
      const roomNights = reservations.reduce((s, r) => s + r.totalNights, 0);
      const occupancyPct = Math.round((roomNights / (totalRooms * days)) * 100);

      return NextResponse.json({ type, from, to, occupancyPct, totalRooms, roomNights, days, records: reservations });
    }

    // ── Guest Register ──────────────────────────────────────────────────────
    case "guest_register": {
      const reservations = await prisma.reservation.findMany({
        where: { checkInDate: { gte: from, lte: to } },
        include: {
          guest: true,
          room: { select: { number: true, floor: true } },
        },
        orderBy: { checkInDate: "asc" },
      });
      return NextResponse.json({ type, from, to, records: reservations });
    }

    // ── Outstanding Balances ────────────────────────────────────────────────
    case "outstanding": {
      const invoices = await prisma.invoice.findMany({
        where: { paymentStatus: { in: ["PENDING", "PARTIAL"] }, isCancelled: false },
        include: {
          reservation: { include: { guest: { select: { name: true, mobile: true } }, room: { select: { number: true } } } },
          payments: true,
        },
        orderBy: { invoiceDate: "asc" },
      });
      return NextResponse.json({ type, records: invoices });
    }

    // ── Low Stock / Inventory ───────────────────────────────────────────────
    case "inventory": {
      const items = await prisma.inventoryItem.findMany({
        where: { isActive: true },
        orderBy: { name: "asc" },
      });
      const lowStock = items.filter(i => Number(i.currentStock) <= Number(i.reorderLevel));
      return NextResponse.json({ type, records: items, lowStock });
    }

    default:
      return NextResponse.json({ message: `Unknown report type: ${type}` }, { status: 400 });
  }
}
