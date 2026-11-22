// Housekeeping page
import { Metadata } from "next";
import { CheckSquare, AlertCircle, Clock } from "lucide-react";

export const metadata: Metadata = { title: "Housekeeping" };

const FLOORS = [1, 2, 3];
const ROOMS_PER_FLOOR = 5;

export default function HousekeepingPage() {
  return (
    <div className="space-y-5 animate-fade-in">
      <div>
        <h1 className="font-serif text-2xl text-navy-700">Housekeeping</h1>
        <p className="text-muted-foreground text-sm">
          Daily cleaning tasks and maintenance issues
        </p>
      </div>

      {/* Summary strip */}
      <div className="grid grid-cols-3 gap-4">
        <div className="kpi-card border-l-4 border-orange-400">
          <span className="kpi-value text-orange-600">0</span>
          <span className="kpi-label flex items-center gap-1">
            <AlertCircle size={12} /> Dirty Rooms
          </span>
        </div>
        <div className="kpi-card border-l-4 border-purple-400">
          <span className="kpi-value text-purple-600">0</span>
          <span className="kpi-label flex items-center gap-1">
            <Clock size={12} /> Cleaning in Progress
          </span>
        </div>
        <div className="kpi-card border-l-4 border-emerald-400">
          <span className="kpi-value text-emerald-600">0</span>
          <span className="kpi-label flex items-center gap-1">
            <CheckSquare size={12} /> Cleaned Today
          </span>
        </div>
      </div>

      {/* Floor-wise task boards */}
      {FLOORS.map((floor) => (
        <section key={floor}>
          <h2 className="font-medium text-navy-700 mb-3">
            Floor {floor} – Rooms {floor}01–{floor}0{ROOMS_PER_FLOOR}
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-5 gap-3">
            {Array.from({ length: ROOMS_PER_FLOOR }, (_, i) => {
              const roomNo = `${floor}0${i + 1}`;
              return (
                <div
                  key={roomNo}
                  className="bg-white border rounded-xl p-3 flex flex-col gap-2"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-navy-700">{roomNo}</span>
                    <span className="badge-available px-2 py-0.5 rounded-full text-xs">
                      Ready
                    </span>
                  </div>
                  <p className="text-xs text-muted-foreground">Last cleaned: —</p>
                  <button className="text-xs bg-navy-700 text-white rounded-lg py-1 hover:bg-navy-800 transition-colors">
                    Mark Dirty
                  </button>
                </div>
              );
            })}
          </div>
        </section>
      ))}

      {/* Maintenance log */}
      <section>
        <h2 className="font-serif text-lg text-navy-700 mb-3">Maintenance Issues</h2>
        <div className="bg-white rounded-2xl border shadow-sm overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-navy-700 text-gold-100">
              <tr>
                {["Room", "Issue", "Reported By", "Reported At", "Status", "Actions"].map((h) => (
                  <th key={h} className="px-4 py-3 text-left text-xs uppercase font-medium tracking-wide">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              <tr>
                <td colSpan={6} className="px-4 py-10 text-center text-muted-foreground text-sm">
                  No open maintenance issues.
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
