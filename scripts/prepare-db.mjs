// Auto-configures Prisma datasource provider ("sqlite" vs "postgresql")
// based on DATABASE_URL (reading process.env, .env.local, and .env) before `prisma generate` and `next build`.
import fs from "fs";
import path from "path";

function readDbUrlFromEnvFile(filePath) {
  if (!fs.existsSync(filePath)) return "";
  const lines = fs.readFileSync(filePath, "utf8").split(/\r?\n/);
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    if (!trimmed.startsWith("DATABASE_URL=")) continue;
    let val = trimmed.slice("DATABASE_URL=".length).trim();
    if (
      (val.startsWith('"') && val.endsWith('"')) ||
      (val.startsWith("'") && val.endsWith("'"))
    ) {
      val = val.slice(1, -1);
    }
    if (val && !val.includes("USER:PASSWORD@HOST")) return val;
  }
  return "";
}

const root = process.cwd();
const schemaPath = path.join(root, "prisma", "schema.prisma");
const dbUrl =
  process.env.DATABASE_URL ||
  readDbUrlFromEnvFile(path.join(root, ".env.local")) ||
  readDbUrlFromEnvFile(path.join(root, ".env")) ||
  "";

if (!fs.existsSync(schemaPath)) {
  process.exit(0);
}

const isPostgres =
  dbUrl.startsWith("postgresql://") || dbUrl.startsWith("postgres://");
const targetProvider = isPostgres ? "postgresql" : "sqlite";

const current = fs.readFileSync(schemaPath, "utf8");
const updated = current.replace(
  /provider\s*=\s*"(sqlite|postgresql)"/,
  `provider = "${targetProvider}"`
);

if (updated !== current) {
  fs.writeFileSync(schemaPath, updated, "utf8");
  console.log(`[prepare-db] Prisma provider set to "${targetProvider}".`);
} else {
  console.log(`[prepare-db] Prisma provider already "${targetProvider}".`);
}
