import { NextRequest, NextResponse } from "next/server";
import { revokeCurrentSession, getSession } from "@/lib/auth/session";
import { prisma } from "@/lib/db/prisma";

export async function POST(req: NextRequest) {
  const session = await getSession();
  if (session) {
    await prisma.auditLog.create({
      data: {
        userId: session.user.id,
        action: "LOGOUT",
      },
    }).catch(() => {});
  }
  await revokeCurrentSession();

  const accept = req.headers.get("accept") ?? "";
  const isJson = accept.includes("application/json");
  const response = isJson
    ? NextResponse.json({ ok: true, message: "Logged out" })
    : NextResponse.redirect(new URL("/login", req.url), { status: 303 });

  response.cookies.set("rh_session", "", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    maxAge: 0,
    path: "/",
  });
  return response;
}
