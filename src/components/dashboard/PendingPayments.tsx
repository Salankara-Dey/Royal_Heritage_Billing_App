"use client";

import Link from "next/link";
import { AlertTriangle } from "lucide-react";

interface PendingItem {
  id: string;
  invoiceNumber: string;
  ref: string;
  guest: string;
  amount: number;
  due: string;
}

export default function PendingPayments({ items }: { items: PendingItem[] }) {
  return (
    <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5">
      <div className="flex items-center justify-between mb-3">
        <h3 className="font-semibold text-slate-900 text-sm flex items-center gap-2">
          <AlertTriangle size={14} className="text-amber-500" /> Pending Payments
        </h3>
        <Link href="/billing" className="text-xs font-medium text-navy-700 hover:underline">
          View ledger
        </Link>
      </div>
      {items.length === 0 ? (
        <p className="text-xs text-slate-500 py-4 text-center">All issued invoices are settled.</p>
      ) : (
        <ul className="divide-y divide-slate-100">
          {items.slice(0, 5).map((p) => (
            <li key={p.id} className="flex items-start justify-between py-2.5 first:pt-0 last:pb-0 text-sm">
              <div>
                <p className="font-medium text-slate-900">{p.guest}</p>
                <p className="text-xs text-slate-500 tabular-nums">
                  {p.invoiceNumber} (Due {p.due})
                </p>
              </div>
              <span className="text-amber-700 font-semibold tabular-nums">
                ₹{p.amount.toLocaleString("en-IN")}
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
