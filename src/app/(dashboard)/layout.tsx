import { ReactNode } from "react";
import { redirect } from "next/navigation";
import Link from "next/link";
import Sidebar from "@/components/shared/Sidebar";
import TopBar from "@/components/shared/TopBar";
import { getSession } from "@/lib/auth/session";
import { getAlertsData } from "@/lib/data/hms";
import { ShieldAlert } from "lucide-react";

export default async function DashboardLayout({ children }: { children: ReactNode }) {
  const session = await getSession();
  if (!session) redirect("/login");

  const alerts = await getAlertsData().catch(() => ({
    arrivalsToday: 0,
    departuresToday: 0,
    pendingInvoices: 0,
  }));

  return (
    <div className="flex h-screen overflow-hidden bg-slate-50">
      <Sidebar user={session.user} />
      <div className="flex-1 flex flex-col overflow-hidden min-w-0">
        <TopBar user={session.user} initialAlerts={alerts} />
        {session.user.mustChangePassword && (
          <div className="bg-amber-50 border-b border-amber-200 px-6 py-2 flex items-center justify-between text-xs text-amber-900">
            <span className="flex items-center gap-2">
              <ShieldAlert size={14} className="text-amber-600 shrink-0" />
              Security notice: You are using the initial default password. Please change it immediately.
            </span>
            <Link
              href="/settings?tab=security"
              className="font-semibold text-navy-700 hover:underline shrink-0"
            >
              Change Password →
            </Link>
          </div>
        )}
        <main className="flex-1 overflow-y-auto p-6">{children}</main>
      </div>
    </div>
  );
}
