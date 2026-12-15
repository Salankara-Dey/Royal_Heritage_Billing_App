// API route: POST /api/auth (login) and DELETE /api/auth (logout)
// Handles username/email validation, bcrypt verification, account lockout, DB sessions, and AES-GCM encrypted TOTP MFA

import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import bcrypt from "bcryptjs";
import { LoginSchema } from "@/lib/validators/schemas";
import { prisma, withDbRetry, isTransientDbError } from "@/lib/db/prisma";
import { ensureInitialSeed } from "@/lib/db/bootstrap";
import { createSession, revokeCurrentSession, Role } from "@/lib/auth/session";
import { verifyTotpCode } from "@/lib/auth/totp";
import { decryptText } from "@/lib/security/crypto";

const MAX_ATTEMPTS = parseInt(process.env.LOGIN_MAX_ATTEMPTS ?? "5");
const LOCKOUT_MS   = parseInt(process.env.LOGIN_LOCKOUT_MINUTES ?? "15") * 60_000;

function isSecureRequest(req: NextRequest): boolean {
  const proto = req.headers.get("x-forwarded-proto");
  if (proto) return proto.split(",")[0]?.trim() === "https";
  return req.nextUrl.protocol === "https:";
}

export async function POST(req: NextRequest) {
  let body: z.infer<typeof LoginSchema>;
  try {
    body = LoginSchema.parse(await req.json());
  } catch {
    return NextResponse.json({ message: "Invalid request payload" }, { status: 400 });
  }

  const identifier = (body.username || body.email || "").trim().toLowerCase();
  if (!identifier) {
    return NextResponse.json({ message: "Username is required" }, { status: 400 });
  }

  const ip =
    req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ??
    req.headers.get("x-real-ip") ??
    "127.0.0.1";
  const userAgent = req.headers.get("user-agent") ?? undefined;

  try {
    await ensureInitialSeed();

    const user = await withDbRetry(() =>
      prisma.user.findFirst({
        where: {
          OR: [{ username: identifier }, { email: identifier }],
        },
      })
    );

    if (!user || !user.isActive || user.deletedAt) {
      await new Promise((r) => setTimeout(r, 300));
      return NextResponse.json({ message: "Invalid username or password" }, { status: 401 });
    }

    if (user.lockedUntil && user.lockedUntil > new Date()) {
      const minutesLeft = Math.ceil((user.lockedUntil.getTime() - Date.now()) / 60000);
      return NextResponse.json(
        {
          message: `Account temporarily locked due to multiple failed attempts. Try again in ${minutesLeft} minutes.`,
        },
        { status: 429 }
      );
    }

    const valid = await bcrypt.compare(body.password, user.passwordHash);

    if (!valid) {
      const newCount = user.failedLoginCount + 1;
      const isLocked = newCount >= MAX_ATTEMPTS;

      await withDbRetry(() =>
        prisma.user.update({
          where: { id: user.id },
          data: {
            failedLoginCount: newCount,
            lockedUntil: isLocked ? new Date(Date.now() + LOCKOUT_MS) : null,
          },
        })
      );

      await prisma.auditLog
        .create({
          data: {
            userId: user.id,
            action: isLocked ? "ACCOUNT_LOCKED" : "LOGIN_FAILED",
            ipAddress: ip,
            userAgent,
            meta: JSON.stringify({ attempts: newCount }),
          },
        })
        .catch(() => {});

      return NextResponse.json(
        {
          message: isLocked
            ? "Maximum attempts exceeded. Account is locked for 15 minutes."
            : "Invalid username or password",
        },
        { status: 401 }
      );
    }

    // Real TOTP MFA check (decrypt AES-256-GCM secret from DB)
    if (user.mfaEnabled && user.mfaSecret) {
      if (!body.totpCode) {
        return NextResponse.json({ requireTotp: true }, { status: 200 });
      }
      const decryptedSecret = decryptText(user.mfaSecret) ?? "";
      const totpValid = verifyTotpCode(decryptedSecret, body.totpCode);
      if (!totpValid) {
        await prisma.auditLog
          .create({
            data: {
              userId: user.id,
              action: "MFA_FAILED",
              ipAddress: ip,
              userAgent,
            },
          })
          .catch(() => {});
        return NextResponse.json({ message: "Invalid authenticator code" }, { status: 401 });
      }
    }

    await withDbRetry(() =>
      prisma.user.update({
        where: { id: user.id },
        data: {
          failedLoginCount: 0,
          lockedUntil: null,
          lastLoginAt: new Date(),
          lastLoginIp: ip,
        },
      })
    );

    const session = await createSession(
      {
        id: user.id,
        username: user.username,
        name: user.name,
        email: user.email,
        role: user.role as Role,
        mustChangePassword: user.mustChangePassword,
      },
      ip,
      userAgent
    );

    // Non-blocking audit log write so login completes immediately
    prisma.auditLog
      .create({
        data: {
          userId: user.id,
          action: "LOGIN",
          ipAddress: ip,
          userAgent,
        },
      })
      .catch(() => {});

    const response = NextResponse.json({
      ok: true,
      user: {
        id: user.id,
        username: user.username,
        name: user.name,
        email: user.email,
        role: user.role,
        mustChangePassword: user.mustChangePassword,
      },
    });

    response.cookies.set("rh_session", session.token, {
      httpOnly: true,
      secure: isSecureRequest(req),
      sameSite: "lax",
      maxAge: 60 * 60 * 8,
      path: "/",
    });

    return response;
  } catch (err) {
    const e = err as { code?: string; name?: string; message?: string };
    console.error("[Auth Login Error]:", e?.code ?? e?.name, e?.message);

    if (e?.code === "P2021" || e?.code === "P2022") {
      return NextResponse.json(
        {
          message: `Database tables/columns are missing on this environment (${e.code}). Run prisma db push & seed against this database.`,
          code: e.code,
          retryable: false,
        },
        { status: 500 }
      );
    }

    if (isTransientDbError(err)) {
      return NextResponse.json(
        {
          message: "Database connection timed out while signing in. Please try again in a moment.",
          code: e?.code ?? "DB_CONN",
          retryable: true,
        },
        { status: 503 }
      );
    }

    return NextResponse.json(
      {
        message: `Sign-in failed (${e?.code || e?.name || "AUTH_ERROR"}). Please try again or check database setup.`,
        code: e?.code || e?.name || "AUTH_ERROR",
        retryable: false,
      },
      { status: 500 }
    );
  }
}

export async function DELETE(req: NextRequest) {
  await revokeCurrentSession();
  const response = NextResponse.json({ ok: true, message: "Logged out" });
  response.cookies.set("rh_session", "", {
    httpOnly: true,
    secure: isSecureRequest(req),
    sameSite: "lax",
    maxAge: 0,
    path: "/",
  });
  return response;
}
