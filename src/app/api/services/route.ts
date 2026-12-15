import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth/session";
import { getServicesData } from "@/lib/data/hms";

export const dynamic = "force-dynamic";

export async function GET() {
  const session = await getSession();
  if (!session) return NextResponse.json({ message: "Unauthorized" }, { status: 401 });

  const services = await getServicesData();
  return NextResponse.json(services);
}
