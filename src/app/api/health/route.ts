import { NextResponse } from "next/server";
import { checkDbConnection } from "@/lib/db/prisma";
import { getKeyConfigurationStatus } from "@/lib/security/crypto";

export const dynamic = "force-dynamic";

export async function GET() {
  const db = await checkDbConnection();
  const security = getKeyConfigurationStatus();

  if (!db.connected) {
    console.error("[Healthcheck Error]:", db.error);
    return NextResponse.json(
      {
        status: "error",
        service: "The Royal Heritage HMS",
        message: "Database connection unavailable. Retrying automatically.",
        database: {
          connected: false,
          provider: db.provider,
          latencyMs: db.latencyMs,
        },
        security,
        timestamp: new Date().toISOString(),
      },
      { status: 503 }
    );
  }

  return NextResponse.json({
    status: "ok",
    service: "The Royal Heritage HMS",
    database: {
      connected: true,
      schemaReady: db.schemaReady,
      hasUsers: db.hasUsers,
      provider: db.provider,
      latencyMs: db.latencyMs,
      code: db.code,
    },
    security,
    timestamp: new Date().toISOString(),
  });
}
