// AES-256-GCM authenticated encryption & SHA-256 hashing helpers (Node.js crypto)
import crypto from "crypto";

const PREFIX = "enc:v1:";
const DEV_MASTER_FALLBACK =
  "royal_heritage_dev_encryption_key_change_in_production_32chars";

function getAesKey(): Buffer {
  const master =
    process.env.ENCRYPTION_KEY ||
    process.env.AUTH_SECRET ||
    process.env.NEXTAUTH_SECRET ||
    DEV_MASTER_FALLBACK;

  // Derive deterministic 32-byte key via HKDF-SHA256
  return Buffer.from(
    crypto.hkdfSync(
      "sha256",
      Buffer.from(master, "utf8"),
      Buffer.from("royal-heritage-hms-salt-v1", "utf8"),
      Buffer.from("aes-256-gcm-field-encryption", "utf8"),
      32
    )
  );
}

/**
 * Encrypts sensitive plaintext using AES-256-GCM with a random 96-bit IV.
 */
export function encryptText(plain: string | null | undefined): string | null | undefined {
  if (plain === null || plain === undefined || plain === "") return plain;
  if (plain.startsWith(PREFIX)) return plain;

  const key = getAesKey();
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv("aes-256-gcm", key, iv);

  const encrypted = Buffer.concat([cipher.update(plain, "utf8"), cipher.final()]);
  const authTag = cipher.getAuthTag();

  return `${PREFIX}${iv.toString("base64")}:${authTag.toString("base64")}:${encrypted.toString("base64")}`;
}

/**
 * Decrypts AES-256-GCM strings produced by encryptText().
 * Returns legacy unencrypted strings untouched.
 */
export function decryptText(value: string | null | undefined): string | null | undefined {
  if (value === null || value === undefined || value === "") return value;
  if (!value.startsWith(PREFIX)) return value;

  try {
    const parts = value.slice(PREFIX.length).split(":");
    if (parts.length !== 3) return value;

    const [ivB64, tagB64, dataB64] = parts;
    const key = getAesKey();
    const iv = Buffer.from(ivB64!, "base64");
    const authTag = Buffer.from(tagB64!, "base64");
    const encrypted = Buffer.from(dataB64!, "base64");

    const decipher = crypto.createDecipheriv("aes-256-gcm", key, iv);
    decipher.setAuthTag(authTag);

    const decrypted = Buffer.concat([decipher.update(encrypted), decipher.final()]);
    return decrypted.toString("utf8");
  } catch {
    return "[Encrypted – key mismatch]";
  }
}

export function sha256Hex(value: string): string {
  return crypto.createHash("sha256").update(value, "utf8").digest("hex");
}
