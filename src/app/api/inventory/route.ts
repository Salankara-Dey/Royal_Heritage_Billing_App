// Inventory API: GET /api/inventory, POST /api/inventory
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db/prisma";
import { getSession } from "@/lib/auth/session";

export async function GET(req: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
  if (session.user.role === "HOUSEKEEPING") return NextResponse.json({ message: "Forbidden" }, { status: 403 });

  const { searchParams } = new URL(req.url);
  const category  = searchParams.get("category");
  const lowStock  = searchParams.get("low_stock") === "true";

  const items = await prisma.inventoryItem.findMany({
    where: {
      isActive: true,
      ...(category ? { category } : {}),
      ...(lowStock  ? { currentStock: { lte: prisma.inventoryItem.fields.reorderLevel } } : {}),
    },
    orderBy: [{ category: "asc" }, { name: "asc" }],
  });

  return NextResponse.json(items);
}

export async function POST(req: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
  if (!["ADMIN", "MANAGER"].includes(session.user.role)) {
    return NextResponse.json({ message: "Forbidden" }, { status: 403 });
  }

  const body = await req.json();

  // Validate required fields
  if (!body.name || !body.category || !body.unit) {
    return NextResponse.json({ message: "name, category, unit are required" }, { status: 400 });
  }

  const item = await prisma.inventoryItem.create({
    data: {
      name:          body.name,
      description:   body.description,
      category:      body.category,
      unit:          body.unit,
      currentStock:  body.currentStock  ?? 0,
      reorderLevel:  body.reorderLevel  ?? 10,
      costPerUnit:   body.costPerUnit   ?? 0,
    },
  });

  // Log the initial stock as a movement
  if (Number(body.currentStock) > 0) {
    await prisma.stockMovement.create({
      data: {
        inventoryItemId: item.id,
        type:            "ADJUSTMENT",
        quantity:        body.currentStock,
        notes:           "Opening stock",
        movedBy:         session.user.id,
      },
    });
  }

  await prisma.auditLog.create({
    data: { userId: session.user.id, action: "CREATE", entity: "InventoryItem", entityId: item.id },
  });

  return NextResponse.json(item, { status: 201 });
}
