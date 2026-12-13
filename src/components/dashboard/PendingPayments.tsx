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
    <div className="bg-white rounded-2xl border shadow-sm p-5">
      <div className="flex items-center justify-between mb-3">
        <h3 className="font-semibold text-navy-700 text-sm flex items-center gap-2">
          <AlertTriangle size={14} className="text-amber-500" /> Pending Payments
        </h3>
        <Link href="/billing" className="text-xs text-navy-600 hover:underline">
          View all
        </Link>
      </div>
      {items.length === 0 ? (
        <p className="text-xs text-muted-foreground py-4 text-center">No pending payments 🎉</p>
      ) : (
        <ul className="space-y-3">
          {items.slice(0, 5).map((p) => (
            <li key={p.id} className="flex items-start justify-between text-sm">
              <div>
                <p className="font-medium text-navy-700">{p.guest}</p>
                <p className="text-xs text-muted-foreground">{p.invoiceNumber} · Due: {p.due}</p>
              </div>
              <span className="text-amber-600 font-semibold">
                ₹{p.amount.toLocaleString("en-IN")}
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
