// Shared serialized server-side data queries for Server Components & API routes.
// Guarantees consistent shapes, transient DB retry resilience, minimal selects, and zero Decimal/Date SSR serialization errors.

import { prisma, withDbRetry } from "@/lib/db/prisma";
import { computeReservationFolio } from "@/lib/utils/folio";
import { endOfDay, format, startOfDay, startOfMonth, subDays } from "date-fns";

function toPlainJson<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

export interface AlertsData {
  arrivalsToday: number;
  departuresToday: number;
  pendingInvoices: number;
}

export async function getAlertsData(): Promise<AlertsData> {
  const now = new Date();
  const todayStart = startOfDay(now);
  const todayEnd = endOfDay(now);

  const [arrivalsToday, departuresToday, pendingInvoices] = await withDbRetry(() =>
    Promise.all([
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
      prisma.invoice.count({
        where: { paymentStatus: { in: ["PENDING", "PARTIAL"] }, isCancelled: false },
      }),
    ])
  );

  return { arrivalsToday, departuresToday, pendingInvoices };
}

export async function getDashboardData(role: string) {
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
    recentLogs,
    invoicesLast30,
    reservationsLast30,
  ] = await withDbRetry(() =>
    Promise.all([
      prisma.room.findMany({
        where: { isActive: true },
        select: {
          id: true,
          number: true,
          floor: true,
          status: true,
          cleanlinessStatus: true,
          notes: true,
          roomType: {
            select: {
              id: true,
              name: true,
              baseRate: true,
              gstRatePercent: true,
            },
          },
          reservations: {
            where: { status: { in: ["CONFIRMED", "CHECKED_IN"] } },
            select: {
              id: true,
              bookingRef: true,
              status: true,
              ratePerNight: true,
              checkInDate: true,
              checkOutDate: true,
              guest: { select: { id: true, name: true, mobile: true } },
            },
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
        select: { amount: true },
      }),
      prisma.invoice.findMany({
        where: { invoiceDate: { gte: monthStart }, isCancelled: false },
        select: { grandTotal: true },
      }),
      prisma.invoice.findMany({
        where: { paymentStatus: { in: ["PENDING", "PARTIAL"] }, isCancelled: false },
        select: {
          id: true,
          invoiceNumber: true,
          guestName: true,
          grandTotal: true,
          invoiceDate: true,
          payments: { select: { amount: true, isRefund: true } },
          reservation: { select: { bookingRef: true, checkOutDate: true } },
        },
        orderBy: { invoiceDate: "asc" },
        take: 10,
      }),
      role === "ADMIN" || role === "MANAGER"
        ? prisma.auditLog.findMany({
            select: {
              id: true,
              action: true,
              entity: true,
              entityId: true,
              meta: true,
              createdAt: true,
              user: { select: { name: true, role: true } },
            },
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
        select: { checkInDate: true, checkOutDate: true, totalNights: true },
      }),
    ])
  );

  const totalRooms = rooms.length || 15;
  const availableRooms = rooms.filter((r) => r.status === "AVAILABLE").length;
  const occupiedRooms = rooms.filter((r) => r.status === "OCCUPIED").length;
  const reservedRooms = rooms.filter((r) => r.status === "RESERVED").length;
  const dirtyRooms = rooms.filter(
    (r) => (r.cleanlinessStatus ?? "CLEAN") === "DIRTY" || r.status === "DIRTY"
  ).length;
  const cleaningRooms = rooms.filter(
    (r) => r.cleanlinessStatus === "CLEANING" || r.status === "CLEANING"
  ).length;
  const inspectedRooms = rooms.filter((r) => r.cleanlinessStatus === "INSPECTED").length;
  const cleanRooms = rooms.filter((r) => (r.cleanlinessStatus ?? "CLEAN") === "CLEAN").length;
  const maintenanceRooms = rooms.filter(
    (r) => r.status === "MAINTENANCE" || r.status === "OUT_OF_ORDER"
  ).length;

  const occupancyPercent = Math.round((occupiedRooms / totalRooms) * 100);
  const revenueToday = todayPayments.reduce((s, p) => s + Number(p.amount), 0);
  const revenueMtd = monthInvoices.reduce((s, inv) => s + Number(inv.grandTotal), 0);

  const pendingPaymentsList = pendingInvoices.map((inv) => {
    const paid = inv.payments.reduce(
      (s, p) => s + (p.isRefund ? -Number(p.amount) : Number(p.amount)),
      0
    );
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

  const occupiedRates = rooms
    .filter((r) => r.status === "OCCUPIED")
    .map((r) => Number(r.reservations[0]?.ratePerNight ?? r.roomType.baseRate));
  const adr =
    occupiedRates.length > 0
      ? Math.round(occupiedRates.reduce((a, b) => a + b, 0) / occupiedRates.length)
      : 0;
  const revpar = Math.round(occupiedRates.reduce((a, b) => a + b, 0) / totalRooms);
  const avgLengthOfStay =
    reservationsLast30.length > 0
      ? Math.round(
          (reservationsLast30.reduce((s, r) => s + r.totalNights, 0) /
            reservationsLast30.length) *
            10
        ) / 10
      : 0;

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

  return toPlainJson({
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
      avgLengthOfStay,
      dirtyRooms,
      cleaningRooms,
      inspectedRooms,
      cleanRooms,
      readyRooms: availableRooms,
      maintenanceRooms,
      lowStockItems: 0,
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
            checkInDate: r.reservations[0].checkInDate.toISOString(),
            checkOutDate: r.reservations[0].checkOutDate.toISOString(),
          }
        : null,
    })),
    revenueSeries,
    occupancySeries,
    pendingPaymentsList,
    recentActivity: recentLogs.map((log) => ({
      id: log.id,
      who: log.user?.name ?? "System",
      action: log.action,
      entity: log.entity,
      entityId: log.entityId,
      meta: log.meta,
      createdAt: log.createdAt.toISOString(),
    })),
  });
}

export async function getRoomsData(filters?: { floor?: number; status?: string }) {
  const rooms = await withDbRetry(() =>
    prisma.room.findMany({
      where: {
        isActive: true,
        ...(filters?.floor ? { floor: filters.floor } : {}),
        ...(filters?.status ? { status: filters.status } : {}),
      },
      include: { roomType: true },
      orderBy: [{ floor: "asc" }, { number: "asc" }],
    })
  );

  return toPlainJson(
    rooms.map((r) => ({
      ...r,
      roomType: {
        ...r.roomType,
        baseRate: Number(r.roomType.baseRate),
        gstRatePercent: Number(r.roomType.gstRatePercent),
      },
    }))
  );
}

export async function getServicesData() {
  const services = await withDbRetry(() =>
    prisma.serviceItem.findMany({
      where: { isActive: true },
      orderBy: { name: "asc" },
    })
  );
  return toPlainJson(
    services.map((s) => ({
      ...s,
      defaultRate: Number(s.defaultRate),
      gstRatePercent: Number(s.gstRatePercent),
    }))
  );
}

export async function getReservationsData(filters?: {
  status?: string;
  dateParam?: string;
  q?: string;
}) {
  const status = filters?.status;
  const dateParam = filters?.dateParam;
  const q = filters?.q?.trim();

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const tomorrow = new Date(today);
  tomorrow.setDate(tomorrow.getDate() + 1);

  const whereDate =
    dateParam === "arrivals_today"
      ? { checkInDate: { gte: today, lt: tomorrow }, status: { in: ["CONFIRMED", "PENDING"] } }
      : dateParam === "departures_today"
      ? { checkOutDate: { gte: today, lt: tomorrow }, status: "CHECKED_IN" }
      : dateParam === "in_house"
      ? { status: "CHECKED_IN" }
      : {};

  const reservations = await withDbRetry(() =>
    prisma.reservation.findMany({
      where: {
        ...(status ? { status } : {}),
        ...whereDate,
        ...(q
          ? {
              OR: [
                { bookingRef: { contains: q } },
                { guest: { name: { contains: q } } },
                { guest: { mobile: { contains: q } } },
                { room: { number: { contains: q } } },
              ],
            }
          : {}),
      },
      include: {
        guest: {
          select: {
            id: true,
            name: true,
            mobile: true,
            email: true,
            idType: true,
            idNumberMasked: true,
            consentGiven: true,
          },
        },
        room: { include: { roomType: true } },
        charges: true,
        invoice: {
          include: {
            lineItems: { orderBy: { slNo: "asc" } },
            payments: true,
          },
        },
      },
      orderBy: { checkInDate: "asc" },
      take: 300,
    })
  );

  return toPlainJson(
    reservations.map((r) => ({
      ...r,
      folio: computeReservationFolio(r),
    }))
  );
}

export async function getGuestsData(q?: string) {
  const query = q?.trim() ?? "";

  const guests = await withDbRetry(() =>
    prisma.guest.findMany({
      where: {
        isActive: true,
        OR: query
          ? [
              { name: { contains: query } },
              { mobile: { contains: query } },
              { email: { contains: query } },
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
    })
  );

  return toPlainJson(
    guests.map((g) => ({
      ...g,
      totalStays: g._count.reservations,
      lastStay: g.reservations[0]?.checkInDate ?? null,
    }))
  );
}

export async function getBillingData(filters?: {
  status?: string | null;
  from?: string | null;
  to?: string | null;
}) {
  const status = filters?.status;
  const from = filters?.from;
  const to = filters?.to;

  const [invoices, unbilledReservations, creditNotes] = await withDbRetry(() =>
    Promise.all([
      prisma.invoice.findMany({
        where: {
          ...(status && status !== "ALL" ? { paymentStatus: status } : {}),
          ...(from || to
            ? {
                invoiceDate: {
                  ...(from ? { gte: new Date(from) } : {}),
                  ...(to ? { lte: new Date(to) } : {}),
                },
              }
            : {}),
        },
        include: {
          lineItems: { orderBy: { slNo: "asc" } },
          payments: { orderBy: { paidAt: "desc" } },
          creditNotes: true,
          reservation: {
            select: {
              id: true,
              bookingRef: true,
              checkInDate: true,
              checkOutDate: true,
              totalNights: true,
              numGuests: true,
              guest: {
                select: {
                  id: true,
                  name: true,
                  mobile: true,
                  address: true,
                  city: true,
                  state: true,
                  gstin: true,
                },
              },
              room: {
                select: {
                  id: true,
                  number: true,
                  roomType: { select: { id: true, name: true } },
                },
              },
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
    ])
  );

  return toPlainJson({ invoices, unbilledReservations, creditNotes });
}
