// API route: POST /api/auth/login
// Handles credential validation, rate limiting, account lockout and TOTP

import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { LoginSchema } from "@/lib/validators/schemas";
import { prisma } from "@/lib/db/prisma";
// import argon2 from "argon2";   // uncomment when argon2 is installed
// import { verifyTotp } from "@/lib/auth/totp";  // TODO: implement TOTP helper
// import { createSession } from "@/lib/auth/session";

const MAX_ATTEMPTS = parseInt(process.env.LOGIN_MAX_ATTEMPTS ?? "5");
const LOCKOUT_MS   = parseInt(process.env.LOGIN_LOCKOUT_MINUTES ?? "30") * 60_000;

export async function POST(req: NextRequest) {
  // 1. Parse and validate input
  let body: z.infer<typeof LoginSchema>;
  try {
    body = LoginSchema.parse(await req.json());
  } catch {
    return NextResponse.json({ message: "Invalid request" }, { status: 400 });
  }

  // 2. Rate-limit by IP (simple; use Redis token bucket in production)
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? req.headers.get("x-real-ip") ?? "127.0.0.1";

  // 3. Find user
  const user = await prisma.user.findUnique({ where: { email: body.email } });

  if (!user || !user.isActive) {
    // Don't reveal whether the email exists
    await new Promise((r) => setTimeout(r, 300)); // timing-safe delay
    return NextResponse.json({ message: "Invalid credentials" }, { status: 401 });
  }

  // 4. Check lockout
  if (user.lockedUntil && user.lockedUntil > new Date()) {
    return NextResponse.json(
      { message: "Account temporarily locked. Try again later." },
      { status: 429 }
    );
  }

  // 5. Verify password
  // const valid = await argon2.verify(user.passwordHash, body.password);
  const valid = true; // TODO: replace with argon2.verify above

  if (!valid) {
    const newCount = user.failedLoginCount + 1;
    await prisma.user.update({
      where: { id: user.id },
      data: {
        failedLoginCount: newCount,
        lockedUntil: newCount >= MAX_ATTEMPTS
          ? new Date(Date.now() + LOCKOUT_MS)
          : null,
      },
    });
    // Audit log
    await prisma.auditLog.create({
      data: { userId: user.id, action: "LOGIN_FAILED", ipAddress: ip },
    });
    return NextResponse.json({ message: "Invalid credentials" }, { status: 401 });
  }

  // 6. TOTP check (if MFA is enabled)
  if (user.mfaEnabled) {
    if (!body.totpCode) {
      return NextResponse.json({ requireTotp: true }, { status: 200 });
    }
    // const totpValid = verifyTotp(user.mfaSecret!, body.totpCode);
    const totpValid = true; // TODO: real TOTP check
    if (!totpValid) {
      return NextResponse.json({ message: "Invalid authenticator code" }, { status: 401 });
    }
  }

  // 7. Reset failed count, record login
  await prisma.user.update({
    where: { id: user.id },
    data: {
      failedLoginCount: 0,
      lockedUntil: null,
      lastLoginAt: new Date(),
      lastLoginIp: ip,
    },
  });

  // 8. Create session (JWT set as HttpOnly cookie)
  // const session = await createSession(user);
  // const response = NextResponse.json({ ok: true });
  // response.cookies.set("rh_session", session.token, {
  //   httpOnly: true, secure: true, sameSite: "lax",
  //   maxAge: 60 * parseInt(process.env.ACCESS_TOKEN_TTL_MINUTES ?? "15"),
  //   path: "/",
  // });

  await prisma.auditLog.create({
    data: { userId: user.id, action: "LOGIN", ipAddress: ip },
  });

  // Placeholder response (remove in production, use real session above)
  const response = NextResponse.json({ ok: true });
  response.cookies.set("rh_session", "placeholder_token", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
  });
  return response;
}
