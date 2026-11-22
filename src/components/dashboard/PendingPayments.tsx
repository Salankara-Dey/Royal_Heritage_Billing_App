import { AlertTriangle } from "lucide-react";

const PENDING = [
  { ref: "RH1130", guest: "Prakash Nayak", amount: 5600, due: "2 days" },
  { ref: "RH1131", guest: "Meera Patel", amount: 11200, due: "Today" },
];

export default function PendingPayments() {
  return (
    <div className="bg-white rounded-2xl border shadow-sm p-5">
      <h3 className="font-semibold text-navy-700 text-sm mb-3 flex items-center gap-2">
        <AlertTriangle size={14} className="text-amber-500" /> Pending Payments
      </h3>
      {PENDING.length === 0 ? (
        <p className="text-xs text-muted-foreground">No pending payments 🎉</p>
      ) : (
        <ul className="space-y-3">
          {PENDING.map((p) => (
            <li key={p.ref} className="flex items-start justify-between text-sm">
              <div>
                <p className="font-medium text-navy-700">{p.guest}</p>
                <p className="text-xs text-muted-foreground">{p.ref} · Due: {p.due}</p>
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
