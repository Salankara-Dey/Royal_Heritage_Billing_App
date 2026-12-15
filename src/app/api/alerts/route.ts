import { NextResponse } from "next/server";
import { prisma } from "@/lib/db/prisma";
import { getSession } from "@/lib/auth/session";
import { startOfDay, endOfDay } from "date-fns";

export async function GET() {
  const session = await getSession();
  if (!session) return NextResponse.json({ message: "Unauthorized" }, { status: 401 });

  const now = new Date();
  const todayStart = startOfDay(now);
  const todayEnd = endOfDay(now);

  const [arrivalsToday, departuresToday, pendingInvoices] = await Promise.all([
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
  ]);

  return NextResponse.json({ arrivalsToday, departuresToday, pendingInvoices });
}
