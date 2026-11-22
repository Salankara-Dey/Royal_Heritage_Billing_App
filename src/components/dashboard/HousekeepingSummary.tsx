import { Sparkles } from "lucide-react";

export default function HousekeepingSummary() {
  const stats = [
    { label: "Dirty", count: 0, color: "text-orange-600 bg-orange-50" },
    { label: "Cleaning", count: 0, color: "text-purple-600 bg-purple-50" },
    { label: "Ready", count: 15, color: "text-emerald-600 bg-emerald-50" },
    { label: "Maintenance", count: 0, color: "text-red-600 bg-red-50" },
  ];
  return (
    <div className="bg-white rounded-2xl border shadow-sm p-5">
      <h3 className="font-semibold text-navy-700 text-sm mb-3 flex items-center gap-2">
        <Sparkles size={14} className="text-purple-500" /> Housekeeping
      </h3>
      <div className="grid grid-cols-2 gap-2">
        {stats.map((s) => (
          <div key={s.label} className={`rounded-xl p-3 ${s.color}`}>
            <p className="text-xl font-bold">{s.count}</p>
            <p className="text-xs">{s.label}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
