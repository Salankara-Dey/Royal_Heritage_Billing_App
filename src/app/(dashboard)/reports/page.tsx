// Reports page
import { Metadata } from "next";
import { FileDown } from "lucide-react";

export const metadata: Metadata = { title: "Reports" };

const REPORTS = [
  {
    id: "daily-occupancy",
    title: "Daily Occupancy Report",
    desc: "Room-wise occupancy for any date range",
    icon: "🏨",
  },
  {
    id: "revenue",
    title: "Revenue Report",
    desc: "Total revenue breakdown by room type, date and payment mode",
    icon: "💰",
  },
  {
    id: "arrivals-departures",
    title: "Arrivals & Departures",
    desc: "Guest movement log for a selected date",
    icon: "✈️",
  },
  {
    id: "guest-register",
    title: "Guest Register",
    desc: "Full guest list as required by law; printable",
    icon: "📋",
  },
  {
    id: "gst-summary",
    title: "GST Summary",
    desc: "CGST, SGST and total GST for a filing period — ready for CA",
    icon: "🧾",
  },
  {
    id: "payment-collection",
    title: "Payment Collection",
    desc: "Collections by mode (Cash / UPI / Card) and by staff member",
    icon: "💳",
  },
  {
    id: "outstanding",
    title: "Outstanding Balances",
    desc: "Unpaid and partially paid invoices",
    icon: "⚠️",
  },
  {
    id: "inventory-valuation",
    title: "Inventory Valuation",
    desc: "Current stock value and movement history",
    icon: "📦",
  },
];

export default function ReportsPage() {
  return (
    <div className="space-y-5 animate-fade-in">
      <div>
        <h1 className="font-serif text-2xl text-navy-700">Reports</h1>
        <p className="text-muted-foreground text-sm">
          Generate, preview and export all operational reports
        </p>
      </div>

      {/* Date range selector */}
      <div className="flex gap-3 items-end flex-wrap">
        <div>
          <label className="block text-xs font-medium text-muted-foreground mb-1">From</label>
          <input type="date" className="border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-navy-500" />
        </div>
        <div>
          <label className="block text-xs font-medium text-muted-foreground mb-1">To</label>
          <input type="date" className="border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-navy-500" />
        </div>
        <div className="flex gap-2">
          {["Today", "This Week", "This Month", "This Quarter"].map((p) => (
            <button
              key={p}
              className="text-xs px-3 py-2 border rounded-lg hover:bg-navy-50 hover:border-navy-400 transition-colors"
            >
              {p}
            </button>
          ))}
        </div>
      </div>

      {/* Report cards grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
        {REPORTS.map((r) => (
          <div key={r.id} className="bg-white border rounded-2xl p-5 hover:shadow-md transition-shadow">
            <div className="text-3xl mb-3">{r.icon}</div>
            <h3 className="font-semibold text-navy-700 text-sm mb-1">{r.title}</h3>
            <p className="text-xs text-muted-foreground mb-4">{r.desc}</p>
            <div className="flex gap-2">
              <button className="text-xs flex items-center gap-1 bg-navy-700 text-white px-3 py-1.5 rounded-lg hover:bg-navy-800 transition-colors">
                <FileDown size={12} /> PDF
              </button>
              <button className="text-xs flex items-center gap-1 border border-navy-300 text-navy-700 px-3 py-1.5 rounded-lg hover:bg-navy-50 transition-colors">
                <FileDown size={12} /> Excel
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
