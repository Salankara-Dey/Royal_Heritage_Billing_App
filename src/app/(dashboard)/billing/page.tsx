import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth/session";
import { getBillingData } from "@/lib/data/hms";
import BillingClient from "@/components/billing/BillingClient";

export const dynamic = "force-dynamic";

export default async function BillingPage({
  searchParams,
}: {
  searchParams: Promise<{ invoice?: string; autoprint?: string }>;
}) {
  const session = await getSession();
  if (!session) redirect("/login");
  if (session.user.role === "HOUSEKEEPING") redirect("/rooms");

  const resolvedParams = await searchParams;
  const data = await getBillingData();

  return (
    <BillingClient
      initialInvoices={data.invoices}
      initialUnbilled={data.unbilledReservations}
      initialCreditNotes={data.creditNotes}
      initialInvoiceId={resolvedParams.invoice}
      initialAutoPrint={resolvedParams.autoprint === "1"}
    />
  );
}
