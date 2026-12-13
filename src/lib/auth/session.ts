import crypto from "crypto";
import { cookies } from "next/headers";
import { SignJWT, jwtVerify } from "jose";
import { prisma } from "@/lib/db/prisma";
import { getJwtSecretBytes } from "@/lib/auth/secret";
import { sha256Hex } from "@/lib/security/crypto";

export type Role = "ADMIN" | "MANAGER" | "FRONT_DESK" | "HOUSEKEEPING" | "ACCOUNTANT";

export type SessionUser = {
  id: string;
  username?: string | null;
  name: string;
  email: string;
  role: Role;
  mustChangePassword?: boolean;
};

export type Session = {
  user: SessionUser;
  sessionId?: string;
  expiresAt: Date;
};

export async function createSession(user: SessionUser, ipAddress?: string, userAgent?: string) {
  const jti = crypto.randomUUID();
  const rawRefreshToken = crypto.randomBytes(32).toString("hex");
  const refreshTokenHash = sha256Hex(rawRefreshToken);
  const expiresAt = new Date(Date.now() + 8 * 60 * 60 * 1000);

  const token = await new SignJWT({
    id: user.id,
    username: user.username ?? undefined,
    name: user.name,
    email: user.email,
    role: user.role,
    jti,
  })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("8h")
    .sign(getJwtSecretBytes());

  await prisma.session.create({
    data: {
      userId: user.id,
      token: jti,
      refreshToken: refreshTokenHash,
      ipAddress: ipAddress ?? null,
      userAgent: userAgent ?? null,
      expiresAt,
    },
  });

  return { token, expiresAt, jti };
}

export async function verifySessionToken(token: string): Promise<{ user: SessionUser; jti?: string } | null> {
  try {
    const { payload } = await jwtVerify(token, getJwtSecretBytes());
    return {
      user: {
        id: payload.id as string,
        username: (payload.username as string | undefined) ?? null,
        name: payload.name as string,
        email: payload.email as string,
        role: payload.role as Role,
      },
      jti: payload.jti as string | undefined,
    };
  } catch {
    return null;
  }
}

export async function getSession(): Promise<Session | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get("rh_session")?.value;
  if (!token) return null;

  const verified = await verifySessionToken(token);
  if (!verified) return null;

  if (verified.jti) {
    const dbSession = await prisma.session.findUnique({
      where: { token: verified.jti },
      include: {
        user: {
          select: {
            id: true,
            username: true,
            name: true,
            email: true,
            role: true,
            isActive: true,
            mustChangePassword: true,
          },
        },
      },
    });

    if (
      !dbSession ||
      dbSession.isRevoked ||
      dbSession.expiresAt < new Date() ||
      !dbSession.user.isActive
    ) {
      return null;
    }

    return {
      user: {
        id: dbSession.user.id,
        username: dbSession.user.username,
        name: dbSession.user.name,
        email: dbSession.user.email,
        role: dbSession.user.role as Role,
        mustChangePassword: dbSession.user.mustChangePassword,
      },
      sessionId: dbSession.id,
      expiresAt: dbSession.expiresAt,
    };
  }

  return {
    user: verified.user,
    expiresAt: new Date(Date.now() + 8 * 60 * 60 * 1000),
  };
}

export async function revokeCurrentSession() {
  const cookieStore = await cookies();
  const token = cookieStore.get("rh_session")?.value;
  if (!token) return;

  const verified = await verifySessionToken(token);
  if (verified?.jti) {
    await prisma.session.updateMany({
      where: { token: verified.jti, isRevoked: false },
      data: { isRevoked: true },
    });
  }
}
