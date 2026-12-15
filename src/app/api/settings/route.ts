import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { prisma, checkDbConnection, withDbRetry } from "@/lib/db/prisma";
import { getSession, invalidateUserSessions } from "@/lib/auth/session";
import { generateTotpSecret, generateTotpQrDataUrl, verifyTotpCode } from "@/lib/auth/totp";
import { encryptText, decryptText, getKeyConfigurationStatus } from "@/lib/security/crypto";

export async function GET(req: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ message: "Unauthorized" }, { status: 401 });

  const { searchParams } = new URL(req.url);
  if (searchParams.get("action") === "backup") {
    if (session.user.role !== "ADMIN") {
      return NextResponse.json({ message: "Only Admin can download full backups" }, { status: 403 });
    }
    const [roomTypes, rooms, guests, reservations, invoices, payments, inventory, settings] =
      await Promise.all([
        prisma.roomType.findMany(),
        prisma.room.findMany(),
        prisma.guest.findMany(),
        prisma.reservation.findMany({ include: { charges: true } }),
        prisma.invoice.findMany({ include: { lineItems: true, creditNotes: true } }),
        prisma.payment.findMany(),
        prisma.inventoryItem.findMany(),
        prisma.setting.findMany(),
      ]);

    return NextResponse.json({
      exportedAt: new Date().toISOString(),
      exportedBy: session.user.email,
      data: { roomTypes, rooms, guests, reservations, invoices, payments, inventory, settings },
    });
  }

  const [settingsList, roomTypes, taxRates, currentUser, staff, auditLogs, dbStatus] =
    await withDbRetry(() =>
      Promise.all([
        prisma.setting.findMany(),
        prisma.roomType.findMany({ orderBy: { baseRate: "asc" } }),
        prisma.taxRate.findMany({ orderBy: { effectiveFrom: "desc" } }),
        prisma.user.findUnique({
          where: { id: session.user.id },
          select: {
            id: true,
            name: true,
            email: true,
            role: true,
            mfaEnabled: true,
            mustChangePassword: true,
          },
        }),
        ["ADMIN", "MANAGER"].includes(session.user.role)
          ? prisma.user.findMany({
              where: { deletedAt: null },
              select: {
                id: true,
                username: true,
                name: true,
                email: true,
                role: true,
                isActive: true,
                mfaEnabled: true,
                lastLoginAt: true,
                createdAt: true,
              },
              orderBy: { createdAt: "asc" },
            })
          : Promise.resolve([]),
        ["ADMIN", "MANAGER"].includes(session.user.role)
          ? prisma.auditLog.findMany({
              include: { user: { select: { name: true, email: true } } },
              orderBy: { createdAt: "desc" },
              take: 30,
            })
          : Promise.resolve([]),
        checkDbConnection(),
      ])
    );

  const settings = Object.fromEntries(settingsList.map((s) => [s.key, s.value]));

  return NextResponse.json({
    settings,
    roomTypes: roomTypes.map((rt) => ({
      ...rt,
      baseRate: Number(rt.baseRate),
      gstRatePercent: Number(rt.gstRatePercent),
      amenities: (() => {
        try { return JSON.parse(rt.amenities); } catch { return []; }
      })(),
    })),
    taxRates: taxRates.map((t) => ({
      ...t,
      cgstPercent: Number(t.cgstPercent),
      sgstPercent: Number(t.sgstPercent),
      igstPercent: Number(t.igstPercent),
    })),
    currentUser,
    staff,
    auditLogs,
    systemStatus: {
      database: dbStatus,
      security: getKeyConfigurationStatus(),
    },
  });
}

export async function PATCH(req: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ message: "Unauthorized" }, { status: 401 });

  const body = await req.json();
  const { section } = body;

  // ── 1. Self-service Security: Change password or 2FA TOTP ─────────────────
  if (section === "CHANGE_PASSWORD") {
    const { currentPassword, newPassword } = body;
    if (!currentPassword || !newPassword || String(newPassword).length < 8) {
      return NextResponse.json(
        { message: "Current password and a new password of at least 8 characters are required" },
        { status: 400 }
      );
    }

    const user = await prisma.user.findUnique({ where: { id: session.user.id } });
    if (!user) return NextResponse.json({ message: "User not found" }, { status: 404 });

    const valid = await bcrypt.compare(currentPassword, user.passwordHash);
    if (!valid) {
      return NextResponse.json({ message: "Current password is incorrect" }, { status: 400 });
    }

    const newHash = await bcrypt.hash(newPassword, 12);
    await prisma.user.update({
      where: { id: user.id },
      data: { passwordHash: newHash, mustChangePassword: false },
    });
    invalidateUserSessions(user.id);

    await prisma.auditLog.create({
      data: { userId: user.id, action: "PASSWORD_CHANGED", entity: "User", entityId: user.id },
    });
    return NextResponse.json({ ok: true, message: "Password updated successfully" });
  }

  if (section === "SETUP_TOTP") {
    const { secret, uri } = generateTotpSecret(session.user.username || session.user.email);
    const qrDataUrl = await generateTotpQrDataUrl(uri);
    await prisma.user.update({
      where: { id: session.user.id },
      data: { mfaSecret: encryptText(secret) },
    });
    return NextResponse.json({ secret, qrDataUrl });
  }

  if (section === "ENABLE_TOTP") {
    const { code } = body;
    const user = await prisma.user.findUnique({ where: { id: session.user.id } });
    if (!user?.mfaSecret) {
      return NextResponse.json({ message: "Initiate 2FA setup first" }, { status: 400 });
    }
    const plainSecret = decryptText(user.mfaSecret) ?? "";
    if (!verifyTotpCode(plainSecret, String(code ?? ""))) {
      return NextResponse.json({ message: "Invalid 6-digit authenticator code" }, { status: 400 });
    }
    await prisma.user.update({
      where: { id: user.id },
      data: { mfaEnabled: true },
    });
    await prisma.auditLog.create({
      data: { userId: user.id, action: "MFA_ENABLED", entity: "User", entityId: user.id },
    });
    return NextResponse.json({ ok: true });
  }

  if (section === "DISABLE_TOTP") {
    await prisma.user.update({
      where: { id: session.user.id },
      data: { mfaEnabled: false, mfaSecret: null },
    });
    await prisma.auditLog.create({
      data: { userId: session.user.id, action: "MFA_DISABLED", entity: "User", entityId: session.user.id },
    });
    return NextResponse.json({ ok: true });
  }

  // ── Admin / Manager only for all hotel/tariff/staff settings ─────────────
  if (!["ADMIN", "MANAGER"].includes(session.user.role)) {
    return NextResponse.json({ message: "Forbidden" }, { status: 403 });
  }

  if (section === "SETTINGS") {
    const entries = Object.entries(body.values ?? {});
    for (const [key, value] of entries) {
      await prisma.setting.upsert({
        where: { key },
        update: { value: String(value), updatedBy: session.user.id },
        create: { key, value: String(value), updatedBy: session.user.id },
      });
    }
    await prisma.auditLog.create({
      data: {
        userId: session.user.id,
        action: "SETTINGS_UPDATED",
        entity: "Setting",
        meta: JSON.stringify({ keys: entries.map(([k]) => k) }),
      },
    });
    return NextResponse.json({ ok: true });
  }

  if (section === "ROOM_TYPE") {
    const { id, baseRate, gstRatePercent, maxOccupancy } = body;
    const rt = await prisma.roomType.findUnique({ where: { id } });
    if (!rt) return NextResponse.json({ message: "RoomType not found" }, { status: 404 });

    const updated = await prisma.roomType.update({
      where: { id },
      data: {
        baseRate: Number(baseRate),
        gstRatePercent: Number(gstRatePercent),
        maxOccupancy: Number(maxOccupancy),
      },
    });

    if (Number(rt.baseRate) !== Number(baseRate)) {
      await prisma.tariffHistory.create({
        data: {
          roomTypeId: id,
          oldRate: rt.baseRate,
          newRate: Number(baseRate),
          effectiveFrom: new Date(),
          changedBy: session.user.id,
        },
      });
    }

    await prisma.auditLog.create({
      data: {
        userId: session.user.id,
        action: "TARIFF_UPDATED",
        entity: "RoomType",
        entityId: id,
        meta: JSON.stringify({ name: rt.name, oldRate: rt.baseRate, newRate: baseRate }),
      },
    });

    return NextResponse.json(updated);
  }

  if (section === "CREATE_STAFF") {
    if (session.user.role !== "ADMIN") {
      return NextResponse.json({ message: "Only Admin can create staff users" }, { status: 403 });
    }
    const { username, name, email, password, role } = body;
    if (!name || !email || !password || String(password).length < 8) {
      return NextResponse.json({ message: "Name, email and password (8+ chars) required" }, { status: 400 });
    }
    const cleanUsername = username ? String(username).trim().toLowerCase() : null;
    const cleanEmail = String(email).trim().toLowerCase();
    const existing = await prisma.user.findFirst({
      where: {
        OR: [
          { email: cleanEmail },
          ...(cleanUsername ? [{ username: cleanUsername }] : []),
        ],
      },
    });
    if (existing) {
      return NextResponse.json({ message: "Email or username already exists" }, { status: 409 });
    }
    const passwordHash = await bcrypt.hash(password, 12);
    const created = await prisma.user.create({
      data: {
        username: cleanUsername,
        name,
        email: cleanEmail,
        passwordHash,
        role: role ?? "FRONT_DESK",
        mustChangePassword: true,
      },
      select: { id: true, username: true, name: true, email: true, role: true, isActive: true, mfaEnabled: true },
    });
    await prisma.auditLog.create({
      data: {
        userId: session.user.id,
        action: "STAFF_CREATED",
        entity: "User",
        entityId: created.id,
        meta: JSON.stringify({ email, role }),
      },
    });
    return NextResponse.json(created, { status: 201 });
  }

  if (section === "TOGGLE_STAFF") {
    if (session.user.role !== "ADMIN") {
      return NextResponse.json({ message: "Only Admin can modify staff accounts" }, { status: 403 });
    }
    const { userId, isActive, role } = body;
    if (userId === session.user.id && isActive === false) {
      return NextResponse.json({ message: "Cannot deactivate yourself" }, { status: 400 });
    }
    const updated = await prisma.user.update({
      where: { id: userId },
      data: {
        ...(isActive !== undefined ? { isActive: Boolean(isActive) } : {}),
        ...(role ? { role } : {}),
      },
      select: { id: true, name: true, email: true, role: true, isActive: true },
    });
    invalidateUserSessions(userId);
    return NextResponse.json(updated);
  }

  return NextResponse.json({ message: "Invalid settings section" }, { status: 400 });
}
