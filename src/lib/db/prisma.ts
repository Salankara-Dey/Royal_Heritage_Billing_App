// Prisma client singleton + transient connection retry helpers
// Prevents connection pool exhaustion in dev & serverless warm containers and handles cold-start reconnects

import { PrismaClient } from "@prisma/client";

const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    log: process.env.NODE_ENV === "development" ? ["error", "warn"] : ["error"],
  });

// Cache in all environments so warm serverless/Node workers reuse the same connection pool
globalForPrisma.prisma = prisma;

const TRANSIENT_CODES = new Set(["P1001", "P1002", "P1008", "P1017", "P2024"]);

export function isTransientDbError(err: unknown): boolean {
  if (!err || typeof err !== "object") return false;
  const e = err as { code?: string; message?: string };
  if (e.code && TRANSIENT_CODES.has(e.code)) return true;

  const msg = (e.message || "").toLowerCase();
  return (
    msg.includes("connection terminated") ||
    msg.includes("server has closed the connection") ||
    msg.includes("can't reach database server") ||
    msg.includes("timed out") ||
    msg.includes("econnreset") ||
    msg.includes("econnrefused") ||
    msg.includes("etimedout") ||
    msg.includes("epipe") ||
    msg.includes("socket") ||
    msg.includes("connection pool")
  );
}

/**
 * Retries transient database operations (such as Neon serverless wake-ups or dropped sockets).
 */
export async function withDbRetry<T>(
  operation: () => Promise<T>,
  retries = 3,
  baseDelayMs = 150
): Promise<T> {
  let lastErr: unknown;
  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      return await operation();
    } catch (err) {
      lastErr = err;
      if (attempt >= retries || !isTransientDbError(err)) {
        throw err;
      }
      const delay = baseDelayMs * Math.pow(2, attempt);
      console.warn(
        `[db] Transient database error (attempt ${attempt + 1}/${retries + 1}), retrying in ${delay}ms...`
      );
      await new Promise((r) => setTimeout(r, delay));
      await prisma.$connect().catch(() => {});
    }
  }
  throw lastErr;
}

export function getDbProviderLabel(): "postgresql" | "sqlite" {
  const url = process.env.DATABASE_URL || "";
  return url.startsWith("postgresql://") || url.startsWith("postgres://")
    ? "postgresql"
    : "sqlite";
}

export async function checkDbConnection(): Promise<{
  connected: boolean;
  schemaReady: boolean;
  hasUsers: boolean;
  latencyMs: number;
  provider: "postgresql" | "sqlite";
  error?: string;
  code?: string;
}> {
  const start = Date.now();
  const provider = getDbProviderLabel();
  try {
    await withDbRetry(() => prisma.$queryRaw`SELECT 1`, 2, 120);
  } catch (err) {
    const e = err as { code?: string; message?: string };
    const msg = e?.message || "Database connection failed";
    return {
      connected: false,
      schemaReady: false,
      hasUsers: false,
      latencyMs: Date.now() - start,
      provider,
      code: e?.code,
      error: msg.split("\n")[0]?.slice(0, 160),
    };
  }

  try {
    const userCount = await prisma.user.count();
    return {
      connected: true,
      schemaReady: true,
      hasUsers: userCount > 0,
      latencyMs: Date.now() - start,
      provider,
    };
  } catch (err) {
    const e = err as { code?: string; message?: string };
    const msg = e?.message || "Database schema not initialized";
    return {
      connected: true,
      schemaReady: false,
      hasUsers: false,
      latencyMs: Date.now() - start,
      provider,
      code: e?.code,
      error: msg.split("\n")[0]?.slice(0, 160),
    };
  }
}
