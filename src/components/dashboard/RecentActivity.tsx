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
    <div className="bg-white rounded-2xl border shadow-sm p-5">
      <h3 className="font-semibold text-navy-700 text-sm mb-4 flex items-center gap-2">
        <Clock size={14} /> Recent Security &amp; Operational Audit Activity
      </h3>
      {items.length === 0 ? (
        <p className="text-xs text-muted-foreground">No recent audit events recorded yet.</p>
      ) : (
        <ul className="space-y-3">
          {items.map((e) => (
            <li key={e.id} className="flex items-start gap-3 text-sm border-b last:border-b-0 pb-2.5 last:pb-0">
              <span className="p-1.5 rounded-lg bg-navy-50 text-navy-700 mt-0.5">
                <ShieldCheck size={14} />
              </span>
              <div className="flex-1 min-w-0">
                <p className="text-navy-700 text-xs sm:text-sm">
                  <strong>{e.who}</strong> · <span className="font-mono text-xs bg-gray-100 px-1.5 py-0.5 rounded">{e.action}</span>
                  {e.entity ? ` on ${e.entity}` : ""}
                </p>
                <p className="text-xs text-muted-foreground">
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
