"use client";

import { useState, useEffect, useCallback, Suspense } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Search, UserPlus, ShieldCheck, Eye } from "lucide-react";

function GuestsListContent() {
  const searchParams = useSearchParams();
  const [q, setQ] = useState(searchParams.get("q") ?? "");
  const [guests, setGuests] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/guests?q=${encodeURIComponent(q)}`, { cache: "no-store" });
      if (res.ok) setGuests(await res.json());
    } finally {
      setLoading(false);
    }
  }, [q]);

  useEffect(() => {
    const t = setTimeout(() => {
      load();
    }, q ? 250 : 0);
    return () => clearTimeout(t);
  }, [load, q]);

  return (
    <div className="space-y-5 animate-fade-in">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-serif text-2xl text-navy-700">Guests</h1>
          <p className="text-muted-foreground text-sm">
            Guest register, DPDP Act 2023 consent status, and stay history
          </p>
        </div>
        <Link
          href="/guests/new"
          className="bg-navy-700 hover:bg-navy-800 text-white text-sm px-4 py-2 rounded-lg transition-colors flex items-center gap-2"
        >
          <UserPlus size={15} /> Register Guest
        </Link>
      </div>

      {/* Search */}
      <div className="relative max-w-sm">
        <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
        <input
          type="text"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search by name, mobile, or email…"
          className="w-full pl-9 pr-4 py-2 border rounded-lg text-sm bg-white focus:outline-none focus:ring-2 focus:ring-navy-500"
        />
      </div>

      {/* Table */}
      <div className="bg-white rounded-2xl border shadow-sm overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-navy-700 text-gold-100">
            <tr>
              {["Name", "Mobile", "Email", "ID Type", "Nationality", "Consent", "Total Stays", "Last Stay", "Actions"].map(
                (h) => (
                  <th key={h} className="px-4 py-3 text-left font-medium text-xs uppercase tracking-wide">
                    {h}
                  </th>
                )
              )}
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={9} className="px-4 py-10 text-center text-muted-foreground">
                  Loading guest register…
                </td>
              </tr>
            ) : guests.length === 0 ? (
              <tr>
                <td colSpan={9} className="px-4 py-12 text-center text-muted-foreground">
                  No guests found.{" "}
                  <Link href="/guests/new" className="text-navy-700 underline">Register your first guest</Link>.
                </td>
              </tr>
            ) : (
              guests.map((g) => (
                <tr key={g.id} className="border-b hover:bg-gray-50">
                  <td className="px-4 py-3 font-medium text-navy-700">{g.name}</td>
                  <td className="px-4 py-3 font-mono text-xs">{g.mobile}</td>
                  <td className="px-4 py-3 text-muted-foreground">{g.email || "—"}</td>
                  <td className="px-4 py-3 text-xs">{g.idType || "Pending"}</td>
                  <td className="px-4 py-3 text-xs">
                    {g.nationality} ({g.guestType === "FOREIGN" ? "Form C" : "Domestic"})
                  </td>
                  <td className="px-4 py-3">
                    {g.consentGiven ? (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs bg-emerald-50 text-emerald-700">
                        <ShieldCheck size={11} /> DPDP OK
                      </span>
                    ) : (
                      <span className="px-2 py-0.5 rounded-full text-xs bg-amber-50 text-amber-700">
                        Pending
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-3 font-semibold">{g.totalStays}</td>
                  <td className="px-4 py-3 text-xs text-muted-foreground">
                    {g.lastStay ? new Date(g.lastStay).toLocaleDateString("en-IN") : "—"}
                  </td>
                  <td className="px-4 py-3">
                    <Link
                      href={`/guests/${g.id}`}
                      className="text-xs text-navy-600 hover:underline flex items-center gap-1"
                    >
                      <Eye size={12} /> View
                    </Link>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export default function GuestsPage() {
  return (
    <Suspense fallback={<div className="py-12 text-center text-muted-foreground">Loading guests…</div>}>
      <GuestsListContent />
    </Suspense>
  );
}
