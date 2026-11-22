// Billing / Invoices page
import { Metadata } from "next";
import { FileText, Download } from "lucide-react";

export const metadata: Metadata = { title: "Billing" };

export default function BillingPage() {
  return (
    <div className="space-y-5 animate-fade-in">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-serif text-2xl text-navy-700">Billing & Invoices</h1>
          <p className="text-muted-foreground text-sm">
            GST-compliant tax invoices with CGST + SGST breakdown
          </p>
        </div>
      </div>

      {/* Quick stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          { label: "Today's Revenue", value: "₹0", color: "text-emerald-600" },
          { label: "Pending Payments", value: "₹0", color: "text-amber-600" },
          { label: "This Month", value: "₹0", color: "text-navy-700" },
          { label: "Invoices Issued", value: "0", color: "text-blue-600" },
        ].map((s) => (
          <div key={s.label} className="kpi-card">
            <span className={`kpi-value ${s.color}`}>{s.value}</span>
            <span className="kpi-label">{s.label}</span>
          </div>
        ))}
      </div>

      {/* Tabs */}
      <div className="flex gap-1 bg-muted p-1 rounded-lg w-fit">
        {["All Invoices", "Paid", "Pending", "Credit Notes"].map((tab) => (
          <button
            key={tab}
            className="px-4 py-1.5 text-sm rounded-md transition-colors hover:bg-white hover:shadow-sm"
          >
            {tab}
          </button>
        ))}
      </div>

      {/* Table */}
      <div className="bg-white rounded-2xl border shadow-sm overflow-hidden">
        <div className="flex items-center justify-between p-4 border-b">
          <span className="text-sm font-medium text-navy-700">All Invoices</span>
          <button className="text-sm flex items-center gap-1 text-navy-500 hover:text-navy-700">
            <Download size={14} /> Export
          </button>
        </div>
        <table className="w-full text-sm">
          <thead className="bg-navy-700 text-gold-100">
            <tr>
              {[
                "Invoice No.",
                "Date",
                "Guest",
                "Room",
                "Nights",
                "Taxable (₹)",
                "GST (₹)",
                "Total (₹)",
                "Payment",
                "Actions",
              ].map((h) => (
                <th
                  key={h}
                  className="px-4 py-3 text-left font-medium text-xs uppercase tracking-wide"
                >
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {/* Sample invoice row (matches the uploaded sample) */}
            <tr className="border-b hover:bg-gray-50">
              <td className="px-4 py-3 font-mono text-xs">RH/2026-27/1132</td>
              <td className="px-4 py-3">01.11.2026</td>
              <td className="px-4 py-3">Arjun Kumar Ram</td>
              <td className="px-4 py-3">205 · Deluxe</td>
              <td className="px-4 py-3">6</td>
              <td className="px-4 py-3">16,800.00</td>
              <td className="px-4 py-3">840.00</td>
              <td className="px-4 py-3 font-semibold">17,640.00</td>
              <td className="px-4 py-3">
                <span className="badge-available px-2 py-0.5 rounded-full text-xs">Paid</span>
              </td>
              <td className="px-4 py-3">
                <button className="text-navy-600 hover:underline flex items-center gap-1 text-xs">
                  <FileText size={12} /> PDF
                </button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  );
}
