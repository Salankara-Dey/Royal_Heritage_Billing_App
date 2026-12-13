import { NextResponse } from "next/server";
import { prisma } from "@/lib/db/prisma";
import { getSession } from "@/lib/auth/session";
import { format, subDays, startOfDay, endOfDay, startOfMonth } from "date-fns";

export async function GET() {
  const session = await getSession();
  if (!session) return NextResponse.json({ message: "Unauthorized" }, { status: 401 });

  const now = new Date();
  const todayStart = startOfDay(now);
  const todayEnd = endOfDay(now);
  const monthStart = startOfMonth(now);
  const thirtyDaysAgo = startOfDay(subDays(now, 29));

  const [
    rooms,
    arrivalsToday,
    departuresToday,
    todayPayments,
    monthInvoices,
    pendingInvoices,
    inventoryItems,
    recentLogs,
    invoicesLast30,
    reservationsLast30,
  ] = await Promise.all([
    prisma.room.findMany({
      where: { isActive: true },
      include: {
        roomType: true,
        reservations: {
          where: { status: { in: ["CONFIRMED", "CHECKED_IN"] } },
          include: { guest: { select: { id: true, name: true, mobile: true } } },
          orderBy: { checkInDate: "asc" },
          take: 1,
        },
      },
      orderBy: [{ floor: "asc" }, { number: "asc" }],
    }),
    prisma.reservation.count({
      where: {
        checkInDate: { gte: todayStart, lte: todayEnd },
        status: { in: ["CONFIRMED", "PENDING"] },
      },
    }),
    prisma.reservation.count({
      where: {
        checkOutDate: { gte: todayStart, lte: todayEnd },
        status: "CHECKED_IN",
      },
    }),
    prisma.payment.findMany({
      where: { paidAt: { gte: todayStart, lte: todayEnd }, isRefund: false },
    }),
    prisma.invoice.findMany({
      where: { invoiceDate: { gte: monthStart }, isCancelled: false },
    }),
    prisma.invoice.findMany({
      where: { paymentStatus: { in: ["PENDING", "PARTIAL"] }, isCancelled: false },
      include: {
        payments: true,
        reservation: {
          select: {
            bookingRef: true,
            checkOutDate: true,
          },
        },
      },
      orderBy: { invoiceDate: "asc" },
      take: 10,
    }),
    prisma.inventoryItem.findMany({
      where: { isActive: true },
      orderBy: { currentStock: "asc" },
    }),
    session.user.role === "ADMIN" || session.user.role === "MANAGER"
      ? prisma.auditLog.findMany({
          include: { user: { select: { name: true, role: true } } },
          orderBy: { createdAt: "desc" },
          take: 10,
        })
      : Promise.resolve([]),
    prisma.invoice.findMany({
      where: { invoiceDate: { gte: thirtyDaysAgo }, isCancelled: false },
      select: { invoiceDate: true, grandTotal: true },
    }),
    prisma.reservation.findMany({
      where: {
        status: { in: ["CHECKED_IN", "CHECKED_OUT", "CONFIRMED"] },
        checkOutDate: { gte: thirtyDaysAgo },
        checkInDate: { lte: todayEnd },
      },
      select: { checkInDate: true, checkOutDate: true },
    }),
  ]);

  const totalRooms = rooms.length || 15;
  const availableRooms = rooms.filter((r) => r.status === "AVAILABLE").length;
  const occupiedRooms = rooms.filter((r) => r.status === "OCCUPIED").length;
  const reservedRooms = rooms.filter((r) => r.status === "RESERVED").length;
  const dirtyRooms = rooms.filter((r) => (r.cleanlinessStatus ?? "CLEAN") === "DIRTY" || r.status === "DIRTY").length;
  const cleaningRooms = rooms.filter((r) => r.cleanlinessStatus === "CLEANING" || r.status === "CLEANING").length;
  const inspectedRooms = rooms.filter((r) => r.cleanlinessStatus === "INSPECTED").length;
  const cleanRooms = rooms.filter((r) => (r.cleanlinessStatus ?? "CLEAN") === "CLEAN").length;
  const maintenanceRooms = rooms.filter((r) => r.status === "MAINTENANCE" || r.status === "OUT_OF_ORDER").length;

  const occupancyPercent = Math.round((occupiedRooms / totalRooms) * 100);
  const revenueToday = todayPayments.reduce((s, p) => s + Number(p.amount), 0);
  const revenueMtd = monthInvoices.reduce((s, inv) => s + Number(inv.grandTotal), 0);

  const pendingPaymentsList = pendingInvoices.map((inv) => {
    const paid = inv.payments.reduce((s, p) => s + (p.isRefund ? -Number(p.amount) : Number(p.amount)), 0);
    const balance = Math.max(0, Number(inv.grandTotal) - paid);
    return {
      id: inv.id,
      invoiceNumber: inv.invoiceNumber,
      ref: inv.reservation?.bookingRef ?? inv.invoiceNumber,
      guest: inv.guestName,
      amount: balance,
      due: inv.reservation?.checkOutDate
        ? format(new Date(inv.reservation.checkOutDate), "dd MMM")
        : format(new Date(inv.invoiceDate), "dd MMM"),
    };
  });

  const pendingPayments = pendingPaymentsList.reduce((s, p) => s + p.amount, 0);

  // Compute ADR & RevPAR based on occupied rooms today
  const occupiedRates = rooms
    .filter((r) => r.status === "OCCUPIED")
    .map((r) => Number(r.reservations[0]?.ratePerNight ?? r.roomType.baseRate));
  const adr = occupiedRates.length > 0
    ? Math.round(occupiedRates.reduce((a, b) => a + b, 0) / occupiedRates.length)
    : 0;
  const revpar = Math.round((occupiedRates.reduce((a, b) => a + b, 0)) / totalRooms);

  const lowStockList = inventoryItems
    .filter((i) => Number(i.currentStock) <= Number(i.reorderLevel))
    .map((i) => ({
      id: i.id,
      name: i.name,
      unit: i.unit,
      stock: Number(i.currentStock),
      reorder: Number(i.reorderLevel),
    }));

  // 30-day charts
  const revenueSeries: { day: string; revenue: number }[] = [];
  const occupancySeries: { day: string; occupancy: number }[] = [];

  for (let i = 29; i >= 0; i--) {
    const d = subDays(now, i);
    const dStart = startOfDay(d);
    const dEnd = endOfDay(d);
    const label = format(d, "MMM d");

    const dayRev = invoicesLast30
      .filter((inv) => inv.invoiceDate >= dStart && inv.invoiceDate <= dEnd)
      .reduce((s, inv) => s + Number(inv.grandTotal), 0);

    const activeOnDay = reservationsLast30.filter(
      (res) => res.checkInDate <= dEnd && res.checkOutDate > dStart
    ).length;

    revenueSeries.push({ day: label, revenue: Math.round(dayRev) });
    occupancySeries.push({
      day: label,
      occupancy: Math.min(100, Math.round((activeOnDay / totalRooms) * 100)),
    });
  }

  return NextResponse.json({
    kpis: {
      totalRooms,
      availableRooms,
      occupiedRooms,
      reservedRooms,
      occupancyPercent,
      arrivalsToday,
      departuresToday,
      revenueToday,
      revenueMtd,
      pendingPayments,
      adr,
      revpar,
      dirtyRooms,
      cleaningRooms,
      inspectedRooms,
      cleanRooms,
      readyRooms: availableRooms,
      maintenanceRooms,
      lowStockItems: lowStockList.length,
    },
    rooms: rooms.map((r) => ({
      id: r.id,
      number: r.number,
      floor: r.floor,
      status: r.status,
      cleanlinessStatus: r.cleanlinessStatus ?? "CLEAN",
      notes: r.notes,
      roomType: {
        id: r.roomType.id,
        name: r.roomType.name,
        baseRate: Number(r.roomType.baseRate),
        gstRatePercent: Number(r.roomType.gstRatePercent),
      },
      activeReservation: r.reservations[0]
        ? {
            id: r.reservations[0].id,
            bookingRef: r.reservations[0].bookingRef,
            status: r.reservations[0].status,
            guestName: r.reservations[0].guest.name,
            guestMobile: r.reservations[0].guest.mobile,
            checkInDate: r.reservations[0].checkInDate,
            checkOutDate: r.reservations[0].checkOutDate,
          }
        : null,
    })),
    revenueSeries,
    occupancySeries,
    pendingPaymentsList,
    lowStockList,
    recentActivity: recentLogs.map((log) => ({
      id: log.id,
      who: log.user?.name ?? "System",
      action: log.action,
      entity: log.entity,
      entityId: log.entityId,
      meta: log.meta,
      createdAt: log.createdAt,
    })),
  });
}
