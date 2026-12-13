// Inventory API: GET /api/inventory, POST /api/inventory, PATCH /api/inventory
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db/prisma";
import { getSession } from "@/lib/auth/session";

export async function GET(req: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
  if (session.user.role === "HOUSEKEEPING") {
    return NextResponse.json({ message: "Forbidden" }, { status: 403 });
  }

  const { searchParams } = new URL(req.url);
  const category = searchParams.get("category");
  const lowStock = searchParams.get("low_stock") === "true";

  const items = await prisma.inventoryItem.findMany({
    where: {
      isActive: true,
      ...(category && category !== "All" ? { category } : {}),
    },
    include: {
      stockMovements: {
        select: { quantity: true, type: true, movedAt: true },
      },
    },
    orderBy: [{ category: "asc" }, { name: "asc" }],
  });

  const vendors = await prisma.vendor.findMany({
    where: { isActive: true },
    orderBy: { name: "asc" },
  });

  const mapped = items.map((item) => {
    const inQty = item.stockMovements
      .filter((m) => Number(m.quantity) > 0)
      .reduce((s, m) => s + Number(m.quantity), 0);
    const outQty = item.stockMovements
      .filter((m) => Number(m.quantity) < 0)
      .reduce((s, m) => s + Math.abs(Number(m.quantity)), 0);
    const current = Number(item.currentStock);
    const reorder = Number(item.reorderLevel);
    return {
      id: item.id,
      name: item.name,
      description: item.description,
      category: item.category,
      unit: item.unit,
      currentStock: current,
      reorderLevel: reorder,
      costPerUnit: Number(item.costPerUnit),
      inQty,
      outQty,
      isLowStock: current <= reorder,
    };
  });

  const filtered = lowStock ? mapped.filter((i) => i.isLowStock) : mapped;
  return NextResponse.json({
    items: filtered,
    lowStockCount: mapped.filter((i) => i.isLowStock).length,
    vendors,
  });
}

export async function POST(req: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
  if (!["ADMIN", "MANAGER", "FRONT_DESK"].includes(session.user.role)) {
    return NextResponse.json({ message: "Forbidden" }, { status: 403 });
  }

  const body = await req.json();

  // Handle purchase recording
  if (body.action === "RECORD_PURCHASE") {
    const { vendorName, invoiceNo, notes, lines } = body;
    if (!vendorName || !Array.isArray(lines) || lines.length === 0) {
      return NextResponse.json({ message: "Vendor and at least one item line required" }, { status: 400 });
    }

    let vendor = await prisma.vendor.findFirst({ where: { name: vendorName.trim() } });
    if (!vendor) {
      vendor = await prisma.vendor.create({ data: { name: vendorName.trim() } });
    }

    const totalAmount = lines.reduce(
      (s: number, l: any) => s + Number(l.quantity) * Number(l.unitCost),
      0
    );

    const purchaseRef = `PO-${Date.now().toString().slice(-6)}`;
    const purchase = await prisma.purchase.create({
      data: {
        purchaseRef,
        vendorId: vendor.id,
        purchaseDate: new Date(),
        invoiceNo: invoiceNo || null,
        totalAmount,
        notes: notes || null,
        lines: {
          create: lines.map((l: any) => ({
            inventoryItemId: l.inventoryItemId,
            quantity: Number(l.quantity),
            unitCost: Number(l.unitCost),
            amount: Number(l.quantity) * Number(l.unitCost),
          })),
        },
      },
      include: { lines: true },
    });

    for (const l of lines) {
      const qty = Number(l.quantity);
      await prisma.inventoryItem.update({
        where: { id: l.inventoryItemId },
        data: {
          currentStock: { increment: qty },
          ...(Number(l.unitCost) > 0 ? { costPerUnit: Number(l.unitCost) } : {}),
        },
      });
      await prisma.stockMovement.create({
        data: {
          inventoryItemId: l.inventoryItemId,
          type: "PURCHASE_IN",
          quantity: qty,
          reference: purchaseRef,
          notes: `Purchase from ${vendor.name}`,
          movedBy: session.user.id,
        },
      });
    }

    await prisma.auditLog.create({
      data: {
        userId: session.user.id,
        action: "PURCHASE_RECORDED",
        entity: "Purchase",
        entityId: purchase.id,
        meta: JSON.stringify({ purchaseRef, totalAmount }),
      },
    });

    return NextResponse.json(purchase, { status: 201 });
  }

  // Create new inventory item
  if (!["ADMIN", "MANAGER"].includes(session.user.role)) {
    return NextResponse.json({ message: "Forbidden" }, { status: 403 });
  }

  if (!body.name || !body.category || !body.unit) {
    return NextResponse.json({ message: "name, category, unit are required" }, { status: 400 });
  }

  const item = await prisma.inventoryItem.create({
    data: {
      name:          body.name,
      description:   body.description,
      category:      body.category,
      unit:          body.unit,
      currentStock:  Number(body.currentStock ?? 0),
      reorderLevel:  Number(body.reorderLevel ?? 10),
      costPerUnit:   Number(body.costPerUnit ?? 0),
    },
  });

  if (Number(body.currentStock) > 0) {
    await prisma.stockMovement.create({
      data: {
        inventoryItemId: item.id,
        type:            "ADJUSTMENT",
        quantity:        Number(body.currentStock),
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

export async function PATCH(req: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
  if (!["ADMIN", "MANAGER", "FRONT_DESK"].includes(session.user.role)) {
    return NextResponse.json({ message: "Forbidden" }, { status: 403 });
  }

  const body = await req.json();
  const { id, delta, type, notes, reorderLevel, costPerUnit } = body;
  if (!id) return NextResponse.json({ message: "Item id required" }, { status: 400 });

  const item = await prisma.inventoryItem.findUnique({ where: { id } });
  if (!item) return NextResponse.json({ message: "Item not found" }, { status: 404 });

  const qtyDelta = Number(delta ?? 0);
  const newStock = Math.max(0, Number(item.currentStock) + qtyDelta);

  const updated = await prisma.inventoryItem.update({
    where: { id },
    data: {
      currentStock: newStock,
      ...(reorderLevel !== undefined ? { reorderLevel: Number(reorderLevel) } : {}),
      ...(costPerUnit !== undefined ? { costPerUnit: Number(costPerUnit) } : {}),
    },
  });

  if (qtyDelta !== 0) {
    await prisma.stockMovement.create({
      data: {
        inventoryItemId: id,
        type: type ?? (qtyDelta > 0 ? "PURCHASE_IN" : "HOUSEKEEPING_OUT"),
        quantity: qtyDelta,
        notes: notes ?? "Manual adjustment",
        movedBy: session.user.id,
      },
    });
  }

  return NextResponse.json(updated);
}
