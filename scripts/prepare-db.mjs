// Auto-configures Prisma datasource provider ("sqlite" vs "postgresql")
// based on DATABASE_URL before `prisma generate` and `next build`.
import fs from "fs";
import path from "path";

const schemaPath = path.join(process.cwd(), "prisma", "schema.prisma");
const dbUrl = process.env.DATABASE_URL || "";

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
