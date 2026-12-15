import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth/session";
import { getReservationsData, getRoomsData, getServicesData } from "@/lib/data/hms";
import ReservationsClient from "@/components/reservations/ReservationsClient";

export const dynamic = "force-dynamic";

export default async function ReservationsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const session = await getSession();
  if (!session) redirect("/login");
  if (session.user.role === "HOUSEKEEPING") redirect("/rooms");

  const resolvedParams = await searchParams;
  const q = resolvedParams.q ?? "";

  const [reservations, rooms, services] = await Promise.all([
    getReservationsData({ q: q || undefined }),
    getRoomsData(),
    getServicesData(),
  ]);

  return (
    <ReservationsClient
      initialReservations={reservations}
      initialRooms={rooms}
      initialServices={services}
      initialQuery={q}
    />
  );
}
