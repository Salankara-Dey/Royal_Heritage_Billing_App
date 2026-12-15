// Ensures persistent .env and .env.local configuration across dev, build, and DB CLI runs.
// - Never regenerates or overwrites existing real AUTH_SECRET, ENCRYPTION_KEY, or DATABASE_URL values.
// - Synchronizes values between .env.local and .env so Next.js and Prisma CLI share the exact same config.

import crypto from "crypto";
import fs from "fs";
import path from "path";

const root = process.cwd();
const envPath = path.join(root, ".env");
const envLocalPath = path.join(root, ".env.local");

const PLACEHOLDER_SECRETS = new Set([
  "",
  "your-secret-here-min-32-chars",
  "your-32-char-encryption-key-for-aes-256-gcm",
  "dev-secret-change-before-production-32chars-min",
  "dev-encryption-key-change-before-production-32c",
  "royal_heritage_dev_secret_key_change_in_production_32chars_min",
  "royal_heritage_dev_encryption_key_change_in_production_32chars",
]);

function parseEnvFile(filePath) {
  const map = new Map();
  if (!fs.existsSync(filePath)) return { map, lines: [] };
  const raw = fs.readFileSync(filePath, "utf8");
  const lines = raw.split(/\r?\n/);
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eq = trimmed.indexOf("=");
    if (eq === -1) continue;
    const key = trimmed.slice(0, eq).trim();
    let val = trimmed.slice(eq + 1).trim();
    if (
      (val.startsWith('"') && val.endsWith('"')) ||
      (val.startsWith("'") && val.endsWith("'"))
    ) {
      val = val.slice(1, -1);
    }
    map.set(key, val);
  }
  return { map, lines };
}

function isPlaceholder(val) {
  return !val || PLACEHOLDER_SECRETS.has(val.trim());
}

function generateKey() {
  return crypto.randomBytes(32).toString("hex");
}

function upsertEnvContent(filePath, updates, seedDefaults) {
  const existing = fs.existsSync(filePath)
    ? fs.readFileSync(filePath, "utf8").split(/\r?\n/)
    : [];
  const remaining = new Map(Object.entries(updates));
  const out = [];

  for (const line of existing) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) {
      out.push(line);
      continue;
    }
    const eq = trimmed.indexOf("=");
    if (eq === -1) {
      out.push(line);
      continue;
    }
    const key = trimmed.slice(0, eq).trim();
    if (remaining.has(key)) {
      const nextVal = remaining.get(key);
      out.push(`${key}="${String(nextVal).replace(/"/g, '\\"')}"`);
      remaining.delete(key);
    } else {
      out.push(line);
    }
  }

  for (const [key, val] of remaining.entries()) {
    out.push(`${key}="${String(val).replace(/"/g, '\\"')}"`);
  }

  if (existing.length === 0 && seedDefaults) {
    const header = [
      "# Persistent Royal Heritage HMS Environment (auto-managed, git-ignored)",
      ...out,
    ];
    fs.writeFileSync(filePath, header.join("\n").trimEnd() + "\n", "utf8");
    return;
  }

  fs.writeFileSync(filePath, out.join("\n").trimEnd() + "\n", "utf8");
}

// On read-only / cloud CI environments (e.g. Vercel), rely on platform env vars and skip writing local files.
if (process.env.VERCEL || process.env.CI) {
  process.exit(0);
}

const envParsed = parseEnvFile(envPath);
const localParsed = parseEnvFile(envLocalPath);

const pick = (key) => {
  const fromProc = process.env[key];
  const fromLocal = localParsed.map.get(key);
  const fromEnv = envParsed.map.get(key);
  for (const candidate of [fromProc, fromLocal, fromEnv]) {
    if (candidate && !isPlaceholder(candidate)) return candidate;
  }
  return fromProc || fromLocal || fromEnv || "";
};

let authSecret = pick("AUTH_SECRET");
if (isPlaceholder(authSecret)) {
  authSecret = generateKey();
  console.log("[ensure-env] Generated persistent 256-bit AUTH_SECRET.");
}

let encryptionKey = pick("ENCRYPTION_KEY");
if (isPlaceholder(encryptionKey)) {
  encryptionKey = generateKey();
  console.log("[ensure-env] Generated persistent 256-bit ENCRYPTION_KEY.");
}

// Preserve any explicit PostgreSQL URL over SQLite fallback
const candidatesDb = [
  process.env.DATABASE_URL,
  localParsed.map.get("DATABASE_URL"),
  envParsed.map.get("DATABASE_URL"),
].filter(Boolean);

const nonPlaceholderDb = candidatesDb.find(
  (u) => !u.includes("USER:PASSWORD@HOST")
);
const postgresDb = candidatesDb.find(
  (u) =>
    (u.startsWith("postgresql://") || u.startsWith("postgres://")) &&
    !u.includes("USER:PASSWORD@HOST")
);

// Note: Prisma CLI resolves SQLite relative to prisma/schema.prisma (`file:./dev.db` -> prisma/dev.db),
// whereas Next.js dev also works seamlessly when prisma/dev.db is targeted.
const databaseUrl = postgresDb || nonPlaceholderDb || "file:./dev.db";

const sharedUpdates = {
  DATABASE_URL: databaseUrl,
  AUTH_SECRET: authSecret,
  ENCRYPTION_KEY: encryptionKey,
};

// Also ensure process.env has these in chained scripts
const needsWriteLocal =
  !fs.existsSync(envLocalPath) ||
  localParsed.map.get("AUTH_SECRET") !== authSecret ||
  localParsed.map.get("ENCRYPTION_KEY") !== encryptionKey ||
  localParsed.map.get("DATABASE_URL") !== databaseUrl;

const needsWriteEnv =
  !fs.existsSync(envPath) ||
  envParsed.map.get("AUTH_SECRET") !== authSecret ||
  envParsed.map.get("ENCRYPTION_KEY") !== encryptionKey ||
  envParsed.map.get("DATABASE_URL") !== databaseUrl;

if (needsWriteLocal) {
  upsertEnvContent(envLocalPath, sharedUpdates, !fs.existsSync(envLocalPath));
}
if (needsWriteEnv) {
  // Keep .env focused cleanly on Prisma + runtime secrets so both Prisma CLI and Node scripts stay aligned
  upsertEnvContent(envPath, sharedUpdates, true);
}

console.log(
  `[ensure-env] Persistent keys & connection config verified (${databaseUrl.startsWith("file:") ? "SQLite local" : "PostgreSQL"}).`
);
