import { Clock } from "lucide-react";

const EVENTS = [
  { who: "Admin", what: "Logged in", when: "2 mins ago", icon: "🔐" },
  { who: "Front Desk", what: "Checked in guest Arjun Kumar – Room 205", when: "1 hr ago", icon: "✅" },
  { who: "Admin", what: "Invoice RH/2026-27/1132 issued – ₹17,640", when: "1 hr ago", icon: "🧾" },
  { who: "Housekeeping", what: "Room 204 marked Clean", when: "2 hrs ago", icon: "✨" },
  { who: "Admin", what: "Tariff updated: Deluxe Room → ₹2,800/night", when: "Yesterday", icon: "💰" },
];

export default function RecentActivity() {
  return (
    <div className="bg-white rounded-2xl border shadow-sm p-5">
      <h3 className="font-semibold text-navy-700 text-sm mb-4 flex items-center gap-2">
        <Clock size={14} /> Recent Activity
      </h3>
      <ul className="space-y-3">
        {EVENTS.map((e, i) => (
          <li key={i} className="flex items-start gap-3 text-sm">
            <span className="text-lg">{e.icon}</span>
            <div className="flex-1">
              <p className="text-navy-700">
                <strong>{e.who}</strong>: {e.what}
              </p>
              <p className="text-xs text-muted-foreground">{e.when}</p>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
