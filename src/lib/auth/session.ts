import { cookies } from "next/headers";
import { SignJWT, jwtVerify } from "jose";

export type Role = "ADMIN" | "MANAGER" | "FRONT_DESK" | "HOUSEKEEPING" | "ACCOUNTANT";

export type SessionUser = {
  id:    string;
  name:  string;
  email: string;
  role:  Role;
};

export type Session = {
  user: SessionUser;
  expiresAt: Date;
};

const SECRET_KEY = new TextEncoder().encode(
  process.env.AUTH_SECRET || "royal_heritage_secret_key_change_in_production_min_32_chars"
);

export async function createSessionToken(user: SessionUser): Promise<string> {
  return await new SignJWT({
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
  })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("8h")
    .sign(SECRET_KEY);
}

export async function verifySessionToken(token: string): Promise<SessionUser | null> {
  try {
    const { payload } = await jwtVerify(token, SECRET_KEY);
    return {
      id: payload.id as string,
      name: payload.name as string,
      email: payload.email as string,
      role: payload.role as Role,
    };
  } catch {
    return null;
  }
}

export async function getSession(): Promise<Session | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get("rh_session")?.value;
  if (!token) return null;

  const user = await verifySessionToken(token);
  if (!user) return null;

  return {
    user,
    expiresAt: new Date(Date.now() + 8 * 60 * 60 * 1000),
  };
}
