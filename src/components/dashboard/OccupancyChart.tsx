"use client";

import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Cell,
} from "recharts";

const data = Array.from({ length: 30 }, (_, i) => ({
  day: `Nov ${i + 1}`,
  occupancy: Math.floor(Math.random() * 100),
}));

const getColor = (val: number) => {
  if (val >= 80) return "#10b981";
  if (val >= 50) return "#f59e0b";
  return "#ef4444";
};

export default function OccupancyChart() {
  return (
    <div className="bg-white rounded-2xl border shadow-sm p-5">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h3 className="font-semibold text-navy-700 text-sm">Occupancy % (Last 30 Days)</h3>
          <p className="text-xs text-muted-foreground">Green ≥80%, Yellow ≥50%, Red &lt;50%</p>
        </div>
      </div>
      <ResponsiveContainer width="100%" height={200}>
        <BarChart data={data} margin={{ top: 5, right: 10, left: -20, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
          <XAxis dataKey="day" tick={{ fontSize: 10 }} tickLine={false} />
          <YAxis tick={{ fontSize: 10 }} tickLine={false} axisLine={false}
            tickFormatter={(v) => `${v}%`} domain={[0, 100]} />
          <Tooltip
            formatter={(v: number) => [`${v}%`, "Occupancy"]}
            contentStyle={{ fontSize: 12, borderRadius: 8 }}
          />
          <Bar dataKey="occupancy" radius={[4, 4, 0, 0]}>
            {data.map((d, idx) => (
              <Cell key={idx} fill={getColor(d.occupancy)} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
