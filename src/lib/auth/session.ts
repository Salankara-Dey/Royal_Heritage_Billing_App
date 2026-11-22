// Session helpers – thin wrapper around NextAuth v5 / jose JWTs
// Real implementation wires to next-auth's getServerSession or auth()

import { cookies } from "next/headers";

export type SessionUser = {
  id:    string;
  name:  string;
  email: string;
  role:  "ADMIN" | "MANAGER" | "FRONT_DESK" | "HOUSEKEEPING" | "ACCOUNTANT";
};

export type Session = {
  user: SessionUser;
  expiresAt: Date;
};

/**
 * Returns the current session from the HTTP-only cookie, or null.
 * In production this verifies the JWT signature and checks the DB
 * session table for revocation.
 */
export async function getSession(): Promise<Session | null> {
  // TODO: replace with real JWT verification via jose
  const cookieStore = await cookies();
  const token = cookieStore.get("rh_session")?.value;
  if (!token) return null;

  // Placeholder – real implementation decodes & verifies the JWT here
  return {
    user: {
      id:    "placeholder",
      name:  "Admin",
      email: "admin@royalheritage.com",
      role:  "ADMIN",
    },
    expiresAt: new Date(Date.now() + 1000 * 60 * 60),
  };
}
