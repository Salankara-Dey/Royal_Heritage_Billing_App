import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth/session";
import { getDashboardData } from "@/lib/data/hms";
import DashboardClient, { DashboardResponse } from "@/components/dashboard/DashboardClient";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const session = await getSession();
  if (!session) redirect("/login");

  const data = (await getDashboardData(session.user.role)) as DashboardResponse;
  return <DashboardClient initialData={data} />;
}
