// Zero-touch build/deploy database bootstrapper.
// Runs `prisma db push --skip-generate` against the environment's active DATABASE_URL
// and runs initial seed ONLY if no users exist yet (safe & idempotent for client production DBs).

import { execSync } from "child_process";
import fs from "fs";
import path from "path";

function readEnvVal(filePath, key) {
  if (!fs.existsSync(filePath)) return "";
  const lines = fs.readFileSync(filePath, "utf8").split(/\r?\n/);
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    if (!trimmed.startsWith(`${key}=`)) continue;
    let val = trimmed.slice(key.length + 1).trim();
    if (
      (val.startsWith('"') && val.endsWith('"')) ||
      (val.startsWith("'") && val.endsWith("'"))
    ) {
      val = val.slice(1, -1);
    }
    return val;
  }
  return "";
}

const root = process.cwd();
const dbUrl =
  process.env.DATABASE_URL ||
  readEnvVal(path.join(root, ".env.local"), "DATABASE_URL") ||
  readEnvVal(path.join(root, ".env"), "DATABASE_URL") ||
  "";

if (!dbUrl || dbUrl.includes("USER:PASSWORD@HOST")) {
  console.log("[bootstrap-db] No active DATABASE_URL set; skipping auto schema push.");
  process.exit(0);
}

// Always keep environment variables exported to child processes
process.env.DATABASE_URL = dbUrl;

const isRemote =
  dbUrl.startsWith("postgresql://") || dbUrl.startsWith("postgres://");
const shouldSync =
  process.env.VERCEL === "1" ||
  Boolean(process.env.CI) ||
  process.env.AUTO_DB_SYNC === "true" ||
  !isRemote;

if (!shouldSync) {
  console.log(
    "[bootstrap-db] Local build with remote PostgreSQL detected; skipping blocking remote push (set AUTO_DB_SYNC=true to force)."
  );
  process.exit(0);
}

try {
  console.log("[bootstrap-db] Syncing Prisma schema to deployment database...");
  execSync("node node_modules/prisma/build/index.js db push --skip-generate", {
    stdio: "inherit",
    env: process.env,
    timeout: 45_000,
  });

  // Check if initial seed is needed without touching existing data
  const { PrismaClient } = await import("@prisma/client");
  const prisma = new PrismaClient();
  try {
    const userCount = await prisma.user.count();
    if (userCount === 0) {
      console.log("[bootstrap-db] Empty database detected — running initial seed...");
      execSync("node node_modules/tsx/dist/cli.mjs scripts/seed.ts", {
        stdio: "inherit",
        env: process.env,
        timeout: 45_000,
      });
    } else {
      console.log(`[bootstrap-db] Database ready (${userCount} user account(s) present).`);
    }
  } finally {
    await prisma.$disconnect();
  }
} catch (err) {
  // Never fail an offline local build due to transient DB network isolation; log clearly for deploy diagnostics.
  const msg = err instanceof Error ? err.message : String(err);
  console.warn(
    `[bootstrap-db] Non-fatal sync notice: ${msg.split("\n")[0]}`
  );
}
