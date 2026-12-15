import crypto from "crypto";
import { cache } from "react";
import { cookies } from "next/headers";
import { SignJWT, jwtVerify } from "jose";
import { prisma, withDbRetry } from "@/lib/db/prisma";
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

// Short-lived in-memory cache (20s) to avoid hitting remote DB on every layout/API round-trip
type CachedSessionEntry = {
  session: Session | null;
  cachedUntil: number;
};

const SESSION_CACHE_TTL_MS = 20_000;
const globalForSessionCache = globalThis as unknown as {
  rhSessionCache?: Map<string, CachedSessionEntry>;
};
const sessionCache =
  globalForSessionCache.rhSessionCache ?? new Map<string, CachedSessionEntry>();
globalForSessionCache.rhSessionCache = sessionCache;

export function invalidateSessionCache(jti?: string) {
  if (!jti) return;
  sessionCache.delete(jti);
}

export function invalidateUserSessions(userId: string) {
  for (const [key, entry] of sessionCache.entries()) {
    if (entry.session?.user.id === userId) {
      sessionCache.delete(key);
    }
  }
}

export async function createSession(
  user: SessionUser,
  ipAddress?: string,
  userAgent?: string
) {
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

  const created = await withDbRetry(() =>
    prisma.session.create({
      data: {
        userId: user.id,
        token: jti,
        refreshToken: refreshTokenHash,
        ipAddress: ipAddress ?? null,
        userAgent: userAgent ?? null,
        expiresAt,
      },
    })
  );

  sessionCache.set(jti, {
    session: {
      user,
      sessionId: created.id,
      expiresAt,
    },
    cachedUntil: Date.now() + SESSION_CACHE_TTL_MS,
  });

  return { token, expiresAt, jti };
}

export async function verifySessionToken(
  token: string
): Promise<{ user: SessionUser; jti?: string } | null> {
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

async function resolveSessionUncached(): Promise<Session | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get("rh_session")?.value;
  if (!token) return null;

  const verified = await verifySessionToken(token);
  if (!verified) return null;

  if (verified.jti) {
    const nowMs = Date.now();
    const cached = sessionCache.get(verified.jti);
    if (cached && cached.cachedUntil > nowMs) {
      if (cached.session && cached.session.expiresAt.getTime() > nowMs) {
        return cached.session;
      }
      if (!cached.session) return null;
    }

    const dbSession = await withDbRetry(() =>
      prisma.session.findUnique({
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
      })
    );

    if (
      !dbSession ||
      dbSession.isRevoked ||
      dbSession.expiresAt < new Date() ||
      !dbSession.user.isActive
    ) {
      sessionCache.set(verified.jti, {
        session: null,
        cachedUntil: nowMs + SESSION_CACHE_TTL_MS,
      });
      return null;
    }

    const resolved: Session = {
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

    // Prune cache occasionally to prevent unbounded growth in long-running processes
    if (sessionCache.size > 500) {
      sessionCache.clear();
    }
    sessionCache.set(verified.jti, {
      session: resolved,
      cachedUntil: nowMs + SESSION_CACHE_TTL_MS,
    });

    return resolved;
  }

  return {
    user: verified.user,
    expiresAt: new Date(Date.now() + 8 * 60 * 60 * 1000),
  };
}

// Per-request React deduplication + 20s cross-request memory cache
export const getSession = cache(resolveSessionUncached);

export async function revokeCurrentSession() {
  const cookieStore = await cookies();
  const token = cookieStore.get("rh_session")?.value;
  if (!token) return;

  const verified = await verifySessionToken(token);
  if (verified?.jti) {
    invalidateSessionCache(verified.jti);
    await withDbRetry(() =>
      prisma.session.updateMany({
        where: { token: verified.jti, isRevoked: false },
        data: { isRevoked: true },
      })
    ).catch(() => {});
  }
}
