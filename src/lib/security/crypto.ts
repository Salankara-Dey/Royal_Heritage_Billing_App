// AES-256-GCM authenticated encryption & SHA-256 hashing helpers (Node.js crypto)
import crypto from "crypto";

const PREFIX = "enc:v1:";
const DEV_MASTER_FALLBACK =
  "royal_heritage_dev_encryption_key_change_in_production_32chars";
const LEGACY_LOCAL_DEV_KEY = "dev-encryption-key-change-before-production-32c";
const LEGACY_LOCAL_AUTH = "dev-secret-change-before-production-32chars-min";

function deriveAesKey(master: string): Buffer {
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

function getPrimaryMasterSecret(): string {
  return (
    process.env.ENCRYPTION_KEY ||
    process.env.AUTH_SECRET ||
    process.env.NEXTAUTH_SECRET ||
    DEV_MASTER_FALLBACK
  );
}

function getAesKey(): Buffer {
  return deriveAesKey(getPrimaryMasterSecret());
}

/**
 * Returns non-sensitive key configuration status for diagnostics.
 * Never exposes actual secrets or raw key bytes.
 */
export function getKeyConfigurationStatus() {
  const authRaw = process.env.AUTH_SECRET || process.env.NEXTAUTH_SECRET || "";
  const encRaw = process.env.ENCRYPTION_KEY || "";
  const isDevPlaceholder = (v: string) =>
    !v ||
    v === DEV_MASTER_FALLBACK ||
    v === LEGACY_LOCAL_DEV_KEY ||
    v === LEGACY_LOCAL_AUTH;

  return {
    authSecretPersisted: !isDevPlaceholder(authRaw) && authRaw.length >= 32,
    encryptionKeyPersisted: !isDevPlaceholder(encRaw) && encRaw.length >= 32,
    keyFingerprint: crypto
      .createHash("sha256")
      .update(getPrimaryMasterSecret(), "utf8")
      .digest("hex")
      .slice(0, 8),
  };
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

function decryptWithKey(iv: Buffer, authTag: Buffer, encrypted: Buffer, key: Buffer): string {
  const decipher = crypto.createDecipheriv("aes-256-gcm", key, iv);
  decipher.setAuthTag(authTag);
  return Buffer.concat([decipher.update(encrypted), decipher.final()]).toString("utf8");
}

/**
 * Decrypts AES-256-GCM strings produced by encryptText().
 * Falls back gracefully across configured/legacy keys to prevent breakage when upgrading keys,
 * and returns legacy unencrypted strings untouched.
 */
export function decryptText(value: string | null | undefined): string | null | undefined {
  if (value === null || value === undefined || value === "") return value;
  if (!value.startsWith(PREFIX)) return value;

  const parts = value.slice(PREFIX.length).split(":");
  if (parts.length !== 3) return value;

  const iv = Buffer.from(parts[0]!, "base64");
  const authTag = Buffer.from(parts[1]!, "base64");
  const encrypted = Buffer.from(parts[2]!, "base64");

  const candidates = Array.from(
    new Set(
      [
        getPrimaryMasterSecret(),
        process.env.AUTH_SECRET,
        process.env.NEXTAUTH_SECRET,
        LEGACY_LOCAL_DEV_KEY,
        LEGACY_LOCAL_AUTH,
        DEV_MASTER_FALLBACK,
      ].filter((v): v is string => Boolean(v))
    )
  );

  for (const candidate of candidates) {
    try {
      return decryptWithKey(iv, authTag, encrypted, deriveAesKey(candidate));
    } catch {
      // Try next key candidate for backward compatibility
    }
  }

  return "[Encrypted – key mismatch]";
}

export function sha256Hex(value: string): string {
  return crypto.createHash("sha256").update(value, "utf8").digest("hex");
}
