import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth/session";
import { getGuestsData } from "@/lib/data/hms";
import GuestsClient from "@/components/guests/GuestsClient";

export const dynamic = "force-dynamic";

export default async function GuestsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const session = await getSession();
  if (!session) redirect("/login");
  if (session.user.role === "HOUSEKEEPING") redirect("/rooms");

  const resolvedParams = await searchParams;
  const q = resolvedParams.q ?? "";

  const guests = await getGuestsData(q);

  return <GuestsClient initialGuests={guests} initialQuery={q} />;
}
