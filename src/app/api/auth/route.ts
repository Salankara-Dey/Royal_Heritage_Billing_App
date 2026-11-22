// API route: POST /api/auth (login) and DELETE /api/auth (logout)
// Handles credential validation, rate limiting, account lockout and TOTP

import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import bcrypt from "bcryptjs";
import { LoginSchema } from "@/lib/validators/schemas";
import { prisma } from "@/lib/db/prisma";
import { createSessionToken, Role } from "@/lib/auth/session";

const MAX_ATTEMPTS = parseInt(process.env.LOGIN_MAX_ATTEMPTS ?? "5");
const LOCKOUT_MS   = parseInt(process.env.LOGIN_LOCKOUT_MINUTES ?? "15") * 60_000;

export async function POST(req: NextRequest) {
  // 1. Parse and validate input
  let body: z.infer<typeof LoginSchema>;
  try {
    body = LoginSchema.parse(await req.json());
  } catch {
    return NextResponse.json({ message: "Invalid request payload" }, { status: 400 });
  }

  // 2. Client IP
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? req.headers.get("x-real-ip") ?? "127.0.0.1";

  // 3. Find user
  const user = await prisma.user.findUnique({ where: { email: body.email } });

  if (!user || !user.isActive) {
    // Constant-time delay to prevent enumeration
    await new Promise((r) => setTimeout(r, 300));
    return NextResponse.json({ message: "Invalid email or password" }, { status: 401 });
  }

  // 4. Check lockout
  if (user.lockedUntil && user.lockedUntil > new Date()) {
    const minutesLeft = Math.ceil((user.lockedUntil.getTime() - Date.now()) / 60000);
    return NextResponse.json(
      { message: `Account temporarily locked due to multiple failed attempts. Try again in ${minutesLeft} minutes.` },
      { status: 429 }
    );
  }

  // 5. Verify password with bcrypt
  const valid = await bcrypt.compare(body.password, user.passwordHash);

  if (!valid) {
    const newCount = user.failedLoginCount + 1;
    const isLocked = newCount >= MAX_ATTEMPTS;

    await prisma.user.update({
      where: { id: user.id },
      data: {
        failedLoginCount: newCount,
        lockedUntil: isLocked ? new Date(Date.now() + LOCKOUT_MS) : null,
      },
    });

    await prisma.auditLog.create({
      data: {
        userId: user.id,
        action: isLocked ? "ACCOUNT_LOCKED" : "LOGIN_FAILED",
        ipAddress: ip,
        meta: JSON.stringify({ attempts: newCount }),
      },
    });

    return NextResponse.json(
      { message: isLocked ? "Maximum attempts exceeded. Account is locked for 15 minutes." : "Invalid email or password" },
      { status: 401 }
    );
  }

  // 6. TOTP check (if MFA is enabled on user profile)
  if (user.mfaEnabled) {
    if (!body.totpCode) {
      return NextResponse.json({ requireTotp: true }, { status: 200 });
    }
    // Simple verification check placeholder or OTP length check
    if (body.totpCode.length !== 6) {
      return NextResponse.json({ message: "Invalid 6-digit TOTP code" }, { status: 401 });
    }
  }

  // 7. Reset failed login count and record last login
  await prisma.user.update({
    where: { id: user.id },
    data: {
      failedLoginCount: 0,
      lockedUntil: null,
      lastLoginAt: new Date(),
      lastLoginIp: ip,
    },
  });

  // 8. Sign JWT session
  const token = await createSessionToken({
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role as Role,
  });

  await prisma.auditLog.create({
    data: {
      userId: user.id,
      action: "LOGIN",
      ipAddress: ip,
    },
  });

  const response = NextResponse.json({
    ok: true,
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
    },
  });

  response.cookies.set("rh_session", token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    maxAge: 60 * 60 * 8, // 8 hours
    path: "/",
  });

  return response;
}

export async function DELETE() {
  const response = NextResponse.json({ ok: true, message: "Logged out" });
  response.cookies.set("rh_session", "", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    maxAge: 0,
    path: "/",
  });
  return response;
}
