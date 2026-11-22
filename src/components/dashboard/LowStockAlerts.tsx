import { Package } from "lucide-react";

const LOW_STOCK = [
  { name: "Shampoo (30ml)", stock: 8, reorder: 30 },
  { name: "Conditioner (30ml)", stock: 5, reorder: 30 },
  { name: "Toilet Paper Roll", stock: 12, reorder: 50 },
];

export default function LowStockAlerts() {
  return (
    <div className="bg-white rounded-2xl border shadow-sm p-5">
      <h3 className="font-semibold text-navy-700 text-sm mb-3 flex items-center gap-2">
        <Package size={14} className="text-red-500" /> Low Stock
      </h3>
      {LOW_STOCK.length === 0 ? (
        <p className="text-xs text-muted-foreground">All items stocked well ✓</p>
      ) : (
        <ul className="space-y-2">
          {LOW_STOCK.map((i) => (
            <li key={i.name} className="text-sm">
              <div className="flex justify-between">
                <span className="text-navy-700">{i.name}</span>
                <span className="text-red-600 font-semibold">{i.stock}</span>
              </div>
              <div className="mt-1 h-1.5 bg-gray-100 rounded-full overflow-hidden">
                <div
                  className="h-full bg-red-400 rounded-full"
                  style={{ width: `${Math.min((i.stock / i.reorder) * 100, 100)}%` }}
                />
              </div>
              <p className="text-[10px] text-muted-foreground">Reorder at {i.reorder}</p>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
