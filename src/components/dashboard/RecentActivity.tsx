"use client";

import { Clock, ShieldCheck } from "lucide-react";
import { formatDistanceToNow } from "date-fns";

interface ActivityItem {
  id: string;
  who: string;
  action: string;
  entity?: string | null;
  meta?: string | null;
  createdAt: string;
}

export default function RecentActivity({ items }: { items: ActivityItem[] }) {
  return (
    <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5">
      <h3 className="font-semibold text-slate-900 text-sm mb-4 flex items-center gap-2">
        <Clock size={14} className="text-navy-700" /> Security &amp; Operational Audit Trail
      </h3>
      {items.length === 0 ? (
        <p className="text-xs text-slate-500 py-4 text-center">No recent audit events recorded yet.</p>
      ) : (
        <ul className="divide-y divide-slate-100">
          {items.map((e) => (
            <li key={e.id} className="flex items-start gap-3 text-sm py-2.5 first:pt-0 last:pb-0">
              <span className="p-1.5 rounded-lg bg-slate-100 text-navy-700 mt-0.5">
                <ShieldCheck size={14} />
              </span>
              <div className="flex-1 min-w-0">
                <p className="text-slate-800 text-xs sm:text-sm">
                  <strong className="font-semibold text-slate-900">{e.who}</strong>{" "}
                  <span className="font-mono text-xs bg-slate-100 text-slate-700 px-1.5 py-0.5 rounded">{e.action}</span>
                  {e.entity ? ` on ${e.entity}` : ""}
                </p>
                <p className="text-xs text-slate-500 mt-0.5">
                  {formatDistanceToNow(new Date(e.createdAt), { addSuffix: true })}
                </p>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
