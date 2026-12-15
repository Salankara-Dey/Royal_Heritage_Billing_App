// Edge-compatible JWT secret helper (imported by both Edge middleware and Node APIs)
const DEV_FALLBACK_SECRET =
  "royal_heritage_dev_secret_key_change_in_production_32chars_min";

let warnedMissingProdSecret = false;

export function getJwtSecretBytes(): Uint8Array {
  const raw =
    process.env.AUTH_SECRET ||
    process.env.NEXTAUTH_SECRET ||
    process.env.ENCRYPTION_KEY ||
    DEV_FALLBACK_SECRET;

  if (
    process.env.NODE_ENV === "production" &&
    raw === DEV_FALLBACK_SECRET &&
    !warnedMissingProdSecret
  ) {
    warnedMissingProdSecret = true;
    console.warn(
      "[security] AUTH_SECRET is not set in production! Set a persistent 32+ char AUTH_SECRET env var."
    );
  }

  return new TextEncoder().encode(raw);
}
