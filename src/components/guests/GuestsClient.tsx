"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Search, UserPlus, ShieldCheck, Eye } from "lucide-react";
import { toast } from "sonner";
import { DataTable, DataColumn } from "@/components/ui/DataTable";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { apiFetchJson } from "@/lib/net/api-fetch";

export default function GuestsClient({
  initialGuests,
  initialQuery = "",
}: {
  initialGuests: any[];
  initialQuery?: string;
}) {
  const router = useRouter();
  const [q, setQ] = useState(initialQuery);
  const [guests, setGuests] = useState<any[]>(initialGuests);
  const [loading, setLoading] = useState(false);
  const didMountRef = useRef(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const { res, data } = await apiFetchJson<any[]>(
        `/api/guests?q=${encodeURIComponent(q)}`,
        { cache: "no-store" }
      );
      if (res.ok && Array.isArray(data)) {
        setGuests(data);
      } else {
        toast.error((data as any)?.message ?? "Could not load guests");
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Network error loading guests");
    } finally {
      setLoading(false);
    }
  }, [q]);

  useEffect(() => {
    if (!didMountRef.current) {
      didMountRef.current = true;
      return;
    }
    const t = setTimeout(() => {
      load();
    }, q ? 250 : 0);
    return () => clearTimeout(t);
  }, [load, q]);

  const columns: DataColumn<any>[] = [
    {
      key: "name",
      header: "Guest Name",
      render: (g) => <span className="font-semibold text-slate-900">{g.name}</span>,
    },
    {
      key: "mobile",
      header: "Mobile",
      render: (g) => <span className="font-mono text-xs tabular-nums">+91 {g.mobile}</span>,
    },
    {
      key: "email",
      header: "Email",
      render: (g) => <span className="text-slate-500 text-xs">{g.email || "—"}</span>,
    },
    {
      key: "id",
      header: "ID Proof",
      render: (g) => <span className="text-xs text-slate-600">{g.idType || "Pending"}</span>,
    },
    {
      key: "nat",
      header: "Nationality",
      render: (g) => (
        <span className="text-xs text-slate-600">
          {g.nationality} ({g.guestType === "FOREIGN" ? "Form C" : "Domestic"})
        </span>
      ),
    },
    {
      key: "consent",
      header: "DPDP Consent",
      render: (g) =>
        g.consentGiven ? (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
            <ShieldCheck size={11} /> Verified
          </span>
        ) : (
          <StatusBadge status="PENDING" label="Pending" />
        ),
    },
    {
      key: "stays",
      header: "Stays",
      align: "right",
      render: (g) => <span className="font-bold tabular-nums">{g.totalStays}</span>,
    },
    {
      key: "last",
      header: "Last Stay",
      render: (g) => (
        <span className="text-xs tabular-nums text-slate-500">
          {g.lastStay ? new Date(g.lastStay).toLocaleDateString("en-IN") : "—"}
        </span>
      ),
    },
    {
      key: "actions",
      header: "Actions",
      align: "right",
      render: (g) => (
        <Link
          href={`/guests/${g.id}`}
          onClick={(e) => e.stopPropagation()}
          className="text-xs font-semibold text-navy-700 hover:underline inline-flex items-center gap-1"
        >
          <Eye size={12} /> Profile
        </Link>
      ),
    },
  ];

  return (
    <div className="space-y-5 animate-fade-in">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-serif text-2xl font-bold text-slate-900">Guest Directory</h1>
          <p className="text-slate-500 text-sm">
            Guest register, DPDP Act 2023 consent status, and stay history
          </p>
        </div>
        <Link href="/guests/new" className="btn-primary text-xs">
          <UserPlus size={14} /> Register Guest
        </Link>
      </div>

      {/* Search */}
      <div className="relative max-w-sm">
        <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
        <input
          type="text"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search by name, mobile, or email…"
          className="w-full pl-9 pr-4 py-2 border border-slate-200 rounded-lg text-xs bg-white focus:outline-none focus:ring-2 focus:ring-navy-500/20"
        />
      </div>

      <DataTable
        columns={columns}
        data={guests}
        rowKey={(g) => g.id}
        loading={loading}
        onRowClick={(g) => router.push(`/guests/${g.id}`)}
        emptyTitle="No guests found"
        emptyDescription="Register your first guest with DPDP Act 2023 consent and ID verification."
        emptyActionLabel="+ Register Guest"
        emptyActionHref="/guests/new"
      />
    </div>
  );
}
