import * as OTPAuth from "otpauth";
import QRCode from "qrcode";

const ISSUER = "The Royal Heritage HMS";

export function generateTotpSecret(email: string) {
  const secret = new OTPAuth.Secret({ size: 20 });
  const totp = new OTPAuth.TOTP({
    issuer: ISSUER,
    label: email,
    algorithm: "SHA1",
    digits: 6,
    period: 30,
    secret,
  });

  return {
    secret: secret.base32,
    uri: totp.toString(),
  };
}

export async function generateTotpQrDataUrl(uri: string): Promise<string> {
  return QRCode.toDataURL(uri, {
    width: 220,
    margin: 2,
    color: {
      dark: "#1B2D6B",
      light: "#FFFFFF",
    },
  });
}

export function verifyTotpCode(secretBase32: string, code: string): boolean {
  try {
    const clean = code.replace(/\s+/g, "");
    if (!/^\d{6}$/.test(clean)) return false;

    const totp = new OTPAuth.TOTP({
      issuer: ISSUER,
      algorithm: "SHA1",
      digits: 6,
      period: 30,
      secret: OTPAuth.Secret.fromBase32(secretBase32),
    });

    const delta = totp.validate({ token: clean, window: 1 });
    return delta !== null;
  } catch {
    return false;
  }
}
