// KPI cards shown on the main dashboard
// In production, fetch data via React Server Components or SWR

export default function KpiCards() {
  const cards = [
    { label: "Available Rooms", value: "15", sub: "of 15 total", color: "border-l-emerald-500", vColor: "text-emerald-600" },
    { label: "Occupied",        value: "0",  sub: "0% occupancy", color: "border-l-blue-500",    vColor: "text-blue-600" },
    { label: "Arrivals Today",  value: "0",  sub: "expected",    color: "border-l-amber-500",   vColor: "text-amber-600" },
    { label: "Departures Today",value: "0",  sub: "expected",    color: "border-l-purple-500",  vColor: "text-purple-600" },
    { label: "Revenue Today",   value: "₹0", sub: "cash + UPI",  color: "border-l-navy-500",    vColor: "text-navy-700" },
    { label: "Pending Payments",value: "₹0", sub: "unsettled",   color: "border-l-red-500",     vColor: "text-red-600" },
    { label: "ADR",             value: "₹0", sub: "avg daily rate",color:"border-l-gold-500",   vColor: "text-gold-600" },
    { label: "RevPAR",          value: "₹0", sub: "rev / avail. room", color:"border-l-teal-500", vColor: "text-teal-600" },
  ];

  return (
    <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-8 gap-3">
      {cards.map((c) => (
        <div
          key={c.label}
          className={`kpi-card border-l-4 ${c.color}`}
        >
          <span className={`kpi-value text-xl ${c.vColor}`}>{c.value}</span>
          <span className="kpi-label text-[10px]">{c.label}</span>
          <span className="text-[10px] text-muted-foreground">{c.sub}</span>
        </div>
      ))}
    </div>
  );
}
