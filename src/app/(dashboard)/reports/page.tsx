"use client";

import { useState } from "react";
import { FileDown, Eye, Loader2, X } from "lucide-react";
import { format, startOfWeek, startOfMonth, startOfQuarter } from "date-fns";
import { toast } from "sonner";

const REPORTS = [
  { id: "daily-occupancy",     title: "Daily Occupancy Report", desc: "Room-wise occupancy for any date range", icon: "🏨" },
  { id: "revenue",             title: "Revenue Report",         desc: "Total revenue breakdown by date and payment status", icon: "💰" },
  { id: "arrivals-departures", title: "Arrivals & Departures",  desc: "Guest movement log for a selected date range", icon: "✈️" },
  { id: "guest-register",      title: "Guest Register",         desc: "Full guest register as required by law", icon: "📋" },
  { id: "gst-summary",         title: "GST Summary",            desc: "CGST, SGST, IGST & total GST for CA filing", icon: "🧾" },
  { id: "payment-collection",  title: "Payment Collection",     desc: "Collections by mode (Cash / UPI / Card)", icon: "💳" },
  { id: "outstanding",         title: "Outstanding Balances",   desc: "Unpaid and partially paid invoices", icon: "⚠️" },
  { id: "inventory-valuation", title: "Inventory Valuation",    desc: "Current stock value and low-stock items", icon: "📦" },
];

export default function ReportsPage() {
  const today = format(new Date(), "yyyy-MM-dd");
  const [from, setFrom] = useState(format(startOfMonth(new Date()), "yyyy-MM-dd"));
  const [to, setTo] = useState(today);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [preview, setPreview] = useState<{ title: string; data: any } | null>(null);

  const applyPreset = (preset: string) => {
    const now = new Date();
    setTo(format(now, "yyyy-MM-dd"));
    if (preset === "Today") setFrom(format(now, "yyyy-MM-dd"));
    else if (preset === "This Week") setFrom(format(startOfWeek(now, { weekStartsOn: 1 }), "yyyy-MM-dd"));
    else if (preset === "This Month") setFrom(format(startOfMonth(now), "yyyy-MM-dd"));
    else if (preset === "This Quarter") setFrom(format(startOfQuarter(now), "yyyy-MM-dd"));
  };

  const fetchReport = async (id: string) => {
    const res = await fetch(`/api/reports?type=${id}&from=${from}&to=${to}`, { cache: "no-store" });
    const data = await res.json();
    if (!res.ok) throw new Error(data.message ?? "Failed to generate report");
    return data;
  };

  const handlePreview = async (r: (typeof REPORTS)[0]) => {
    setBusyId(r.id);
    try {
      const data = await fetchReport(r.id);
      setPreview({ title: r.title, data });
    } catch (e: any) {
      toast.error(e.message);
    } finally {
      setBusyId(null);
    }
  };

  const handleExcel = async (r: (typeof REPORTS)[0]) => {
    setBusyId(r.id);
    try {
      const [data, XLSX] = await Promise.all([fetchReport(r.id), import("xlsx")]);
      const flatRecords = (data.records ?? []).map((rec: any) => ({
        ...rec,
        guest: rec.guest?.name ?? rec.guestName ?? undefined,
        room: rec.room?.number ?? undefined,
        invoice: rec.invoice?.invoiceNumber ?? rec.invoiceNumber ?? undefined,
      }));
      const ws = XLSX.utils.json_to_sheet(flatRecords.length > 0 ? flatRecords : [data.summary ?? { message: "No records" }]);
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, r.title.slice(0, 28));
      XLSX.writeFile(wb, `RoyalHeritage_${r.id}_${from}_to_${to}.xlsx`);
      toast.success(`Exported ${r.title} to Excel`);
    } catch (e: any) {
      toast.error(e.message);
    } finally {
      setBusyId(null);
    }
  };

  const handlePdf = async (r: (typeof REPORTS)[0]) => {
    setBusyId(r.id);
    try {
      const [data, { jsPDF }] = await Promise.all([fetchReport(r.id), import("jspdf")]);
      const doc = new jsPDF();
      doc.setFontSize(16);
      doc.text("THE ROYAL HERITAGE - BHUBANESWAR", 14, 18);
      doc.setFontSize(12);
      doc.text(`${r.title} (${from} to ${to})`, 14, 26);

      let y = 38;
      doc.setFontSize(10);
      if (data.summary) {
        doc.text("Summary:", 14, y);
        y += 6;
        for (const [k, v] of Object.entries(data.summary)) {
          doc.text(`• ${k}: ${String(v)}`, 18, y);
          y += 6;
        }
        y += 4;
      }

      doc.text(`Total Records: ${(data.records ?? []).length}`, 14, y);
      y += 8;
      doc.setFontSize(8);
      for (const rec of (data.records ?? []).slice(0, 25)) {
        const line = JSON.stringify({
          ref: rec.invoiceNumber ?? rec.bookingRef ?? rec.name ?? rec.id?.slice(0, 8),
          guest: rec.guest?.name ?? rec.guestName,
          amount: rec.grandTotal ?? rec.amount ?? rec.currentStock,
          status: rec.paymentStatus ?? rec.status,
        });
        doc.text(line.slice(0, 105), 14, y);
        y += 5;
        if (y > 280) {
          doc.addPage();
          y = 18;
        }
      }

      doc.save(`RoyalHeritage_${r.id}_${from}_to_${to}.pdf`);
      toast.success(`Downloaded ${r.title} PDF`);
    } catch (e: any) {
      toast.error(e.message);
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-5 animate-fade-in">
      <div>
        <h1 className="font-serif text-2xl text-navy-700">Reports</h1>
        <p className="text-muted-foreground text-sm">
          Generate, preview and export live operational &amp; GST reports
        </p>
      </div>

      {/* Date range selector */}
      <div className="flex gap-3 items-end flex-wrap">
        <div>
          <label className="block text-xs font-medium text-muted-foreground mb-1">From</label>
          <input
            type="date"
            value={from}
            onChange={(e) => setFrom(e.target.value)}
            className="border rounded-lg px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-navy-500"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-muted-foreground mb-1">To</label>
          <input
            type="date"
            value={to}
            onChange={(e) => setTo(e.target.value)}
            className="border rounded-lg px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-navy-500"
          />
        </div>
        <div className="flex gap-2 flex-wrap">
          {["Today", "This Week", "This Month", "This Quarter"].map((p) => (
            <button
              key={p}
              type="button"
              onClick={() => applyPreset(p)}
              className="text-xs px-3 py-2 bg-white border rounded-lg hover:bg-navy-50 hover:border-navy-400 transition-colors"
            >
              {p}
            </button>
          ))}
        </div>
      </div>

      {/* Report cards grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
        {REPORTS.map((r) => (
          <div key={r.id} className="bg-white border rounded-2xl p-5 hover:shadow-md transition-shadow flex flex-col">
            <div className="text-3xl mb-3">{r.icon}</div>
            <h3 className="font-semibold text-navy-700 text-sm mb-1">{r.title}</h3>
            <p className="text-xs text-muted-foreground mb-4 flex-1">{r.desc}</p>
            <div className="flex gap-1.5 flex-wrap">
              <button
                type="button"
                disabled={busyId === r.id}
                onClick={() => handlePreview(r)}
                className="text-xs flex items-center gap-1 border border-navy-200 text-navy-700 px-2.5 py-1.5 rounded-lg hover:bg-navy-50"
              >
                {busyId === r.id ? <Loader2 size={12} className="animate-spin" /> : <Eye size={12} />} Preview
              </button>
              <button
                type="button"
                disabled={busyId === r.id}
                onClick={() => handlePdf(r)}
                className="text-xs flex items-center gap-1 bg-navy-700 text-white px-2.5 py-1.5 rounded-lg hover:bg-navy-800"
              >
                <FileDown size={12} /> PDF
              </button>
              <button
                type="button"
                disabled={busyId === r.id}
                onClick={() => handleExcel(r)}
                className="text-xs flex items-center gap-1 border border-navy-300 text-navy-700 px-2.5 py-1.5 rounded-lg hover:bg-navy-50"
              >
                <FileDown size={12} /> Excel
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Preview panel */}
      {preview && (
        <div className="bg-white rounded-2xl border shadow-sm p-5 space-y-4">
          <div className="flex items-center justify-between border-b pb-3">
            <div>
              <h2 className="font-serif text-lg text-navy-700 font-bold">{preview.title}</h2>
              <p className="text-xs text-muted-foreground">Period: {from} to {to} · {(preview.data.records ?? []).length} records</p>
            </div>
            <button type="button" onClick={() => setPreview(null)} className="p-1.5 hover:bg-gray-100 rounded-lg">
              <X size={18} />
            </button>
          </div>

          {preview.data.summary && (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {Object.entries(preview.data.summary).map(([k, v]) => (
                <div key={k} className="bg-navy-50 rounded-xl p-3">
                  <div className="text-[11px] uppercase text-muted-foreground">{k.replace(/([A-Z])/g, " $1")}</div>
                  <div className="text-base font-bold text-navy-700">{String(v)}</div>
                </div>
              ))}
            </div>
          )}

          <div className="overflow-x-auto max-h-80">
            <pre className="text-xs bg-gray-50 p-3 rounded-xl overflow-x-auto">
              {JSON.stringify(preview.data.records?.slice(0, 30) ?? [], null, 2)}
            </pre>
          </div>
        </div>
      )}
    </div>
  );
}
