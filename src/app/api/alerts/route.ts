import { NextResponse } from "next/server";
import { prisma } from "@/lib/db/prisma";
import { getSession } from "@/lib/auth/session";

export async function GET() {
  const session = await getSession();
  if (!session) return NextResponse.json({ message: "Unauthorized" }, { status: 401 });

  const [dirtyRooms, inventory, pendingInvoices] = await Promise.all([
    prisma.room.count({
      where: {
        isActive: true,
        OR: [{ cleanlinessStatus: "DIRTY" }, { status: "DIRTY" }],
      },
    }),
    prisma.inventoryItem.findMany({
      where: { isActive: true },
      select: { currentStock: true, reorderLevel: true },
    }),
    prisma.invoice.count({
      where: { paymentStatus: { in: ["PENDING", "PARTIAL"] }, isCancelled: false },
    }),
  ]);

  const lowStockItems = inventory.filter(
    (i) => Number(i.currentStock) <= Number(i.reorderLevel)
  ).length;

  return NextResponse.json({ dirtyRooms, lowStockItems, pendingInvoices });
}
