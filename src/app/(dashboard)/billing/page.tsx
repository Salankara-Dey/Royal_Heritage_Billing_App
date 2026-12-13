"use client";

import { useState, useEffect, useCallback, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { FileText, Download, Plus, IndianRupee, Printer, X } from "lucide-react";
import { toast } from "sonner";
import InvoicePDF from "@/components/billing/InvoicePDF";

const TABS = [
  { id: "ALL", label: "All Invoices" },
  { id: "PAID", label: "Paid" },
  { id: "PENDING", label: "Pending" },
  { id: "PARTIAL", label: "Partial" },
  { id: "CREDIT_NOTES", label: "Credit Notes" },
];

function BillingContent() {
  const searchParams = useSearchParams();
  const [tab, setTab] = useState("ALL");
  const [invoices, setInvoices] = useState<any[]>([]);
  const [unbilled, setUnbilled] = useState<any[]>([]);
  const [creditNotes, setCreditNotes] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const [selectedInvoice, setSelectedInvoice] = useState<any>(null);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [selectedResId, setSelectedResId] = useState("");
  const [payInvoice, setPayInvoice] = useState<any>(null);
  const [payAmount, setPayAmount] = useState(0);
  const [payMode, setPayMode] = useState("UPI");
  const [txnId, setTxnId] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/billing", { cache: "no-store" });
      if (res.ok) {
        const data = await res.json();
        setInvoices(data.invoices ?? []);
        setUnbilled(data.unbilledReservations ?? []);
        setCreditNotes(data.creditNotes ?? []);

        const invParam = searchParams.get("invoice");
        if (invParam) {
          const match = (data.invoices ?? []).find((i: any) => i.id === invParam);
          if (match) setSelectedInvoice(match);
        }
      }
    } finally {
      setLoading(false);
    }
  }, [searchParams]);

  useEffect(() => {
    load();
  }, [load]);

  const todayStr = new Date().toISOString().slice(0, 10);
  const monthPrefix = todayStr.slice(0, 7);

  const todayRevenue = invoices
    .filter((i) => !i.isCancelled && i.invoiceDate.slice(0, 10) === todayStr)
    .reduce((s, i) => s + Number(i.grandTotal), 0);

  const monthRevenue = invoices
    .filter((i) => !i.isCancelled && i.invoiceDate.slice(0, 7) === monthPrefix)
    .reduce((s, i) => s + Number(i.grandTotal), 0);

  const pendingTotal = invoices
    .filter((i) => !i.isCancelled && i.paymentStatus !== "PAID" && i.paymentStatus !== "REFUNDED")
    .reduce((s, i) => {
      const paid = (i.payments ?? []).reduce((ps: number, p: any) => ps + Number(p.amount), 0);
      return s + Math.max(0, Number(i.grandTotal) - paid);
    }, 0);

  const filteredInvoices =
    tab === "ALL" ? invoices : invoices.filter((i) => i.paymentStatus === tab);

  const handleGenerateInvoice = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedResId) return;
    const res = await fetch("/api/billing", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ reservationId: selectedResId }),
    });
    const j = await res.json();
    if (!res.ok) {
      toast.error(j.message ?? "Could not issue invoice");
      return;
    }
    toast.success(`Issued invoice ${j.invoiceNumber}`);
    setShowCreateModal(false);
    setSelectedInvoice(j);
    load();
  };

  const handleRecordPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!payInvoice) return;
    const res = await fetch(`/api/billing/${payInvoice.id}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        amount: payAmount,
        mode: payMode,
        transactionId: txnId || undefined,
      }),
    });
    const j = await res.json();
    if (!res.ok) {
      toast.error(j.message ?? "Payment failed");
      return;
    }
    toast.success(`Payment recorded (${j.paymentStatus})`);
    setPayInvoice(null);
    load();
  };

  const handleExportExcel = async () => {
    const XLSX = await import("xlsx");
    const data = invoices.map((i) => ({
      "Invoice No": i.invoiceNumber,
      Date: new Date(i.invoiceDate).toLocaleDateString("en-IN"),
      Guest: i.guestName,
      Mobile: i.guestMobile,
      Room: i.reservation?.room?.number ?? "",
      Taxable: Number(i.taxableAmount),
      CGST: Number(i.cgstAmount),
      SGST: Number(i.sgstAmount),
      IGST: Number(i.igstAmount),
      "Grand Total": Number(i.grandTotal),
      Status: i.paymentStatus,
    }));
    const ws = XLSX.utils.json_to_sheet(data);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Invoices");
    XLSX.writeFile(wb, `Royal_Heritage_Invoices_${todayStr}.xlsx`);
  };

  const handlePrintInvoice = () => {
    const el = document.getElementById("printable-invoice");
    if (!el) return;
    const win = window.open("", "_blank", "width=900,height=900");
    if (!win) return;
    win.document.write(`
      <html>
        <head>
          <title>Tax Invoice - ${selectedInvoice?.invoiceNumber}</title>
          <style>body { margin: 0; padding: 16px; background: #fff; } @media print { body { padding: 0; } }</style>
        </head>
        <body>${el.outerHTML}</body>
      </html>
    `);
    win.document.close();
    win.focus();
    setTimeout(() => { win.print(); }, 400);
  };

  return (
    <div className="space-y-5 animate-fade-in">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-serif text-2xl text-navy-700">Billing &amp; Invoices</h1>
          <p className="text-muted-foreground text-sm">
            GST-compliant tax invoices with CGST + SGST / IGST breakdown
          </p>
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={handleExportExcel}
            className="border border-navy-300 text-navy-700 hover:bg-navy-50 text-sm px-3.5 py-2 rounded-lg flex items-center gap-1.5"
          >
            <Download size={14} /> Export Excel
          </button>
          <button
            type="button"
            onClick={() => {
              setSelectedResId(unbilled[0]?.id ?? "");
              setShowCreateModal(true);
            }}
            className="bg-navy-700 hover:bg-navy-800 text-white text-sm px-4 py-2 rounded-lg flex items-center gap-1.5"
          >
            <Plus size={14} /> Generate Invoice
          </button>
        </div>
      </div>

      {/* Quick stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          { label: "Today's Invoiced", value: `₹${todayRevenue.toLocaleString("en-IN")}`, color: "text-emerald-600" },
          { label: "Pending Payments", value: `₹${pendingTotal.toLocaleString("en-IN")}`, color: "text-amber-600" },
          { label: "This Month", value: `₹${monthRevenue.toLocaleString("en-IN")}`, color: "text-navy-700" },
          { label: "Invoices Issued", value: String(invoices.length), color: "text-blue-600" },
        ].map((s) => (
          <div key={s.label} className="kpi-card">
            <span className={`kpi-value ${s.color}`}>{s.value}</span>
            <span className="kpi-label">{s.label}</span>
          </div>
        ))}
      </div>

      {/* Tabs */}
      <div className="flex gap-1 bg-muted p-1 rounded-lg w-fit flex-wrap">
        {TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`px-4 py-1.5 text-sm rounded-md transition-colors ${
              tab === t.id ? "bg-white shadow-sm font-medium text-navy-700" : "hover:bg-white/60"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === "CREDIT_NOTES" ? (
        <div className="bg-white rounded-2xl border shadow-sm overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-navy-700 text-gold-100 text-xs uppercase">
              <tr>
                <th className="px-4 py-3 text-left">Credit Note No.</th>
                <th className="px-4 py-3 text-left">Against Invoice</th>
                <th className="px-4 py-3 text-left">Guest</th>
                <th className="px-4 py-3 text-left">Reason</th>
                <th className="px-4 py-3 text-left">Amount (₹)</th>
                <th className="px-4 py-3 text-left">Issued At</th>
              </tr>
            </thead>
            <tbody>
              {creditNotes.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-10 text-center text-muted-foreground">No credit notes issued yet.</td>
                </tr>
              ) : (
                creditNotes.map((cn) => (
                  <tr key={cn.id} className="border-b">
                    <td className="px-4 py-3 font-mono text-xs">{cn.creditNoteNumber}</td>
                    <td className="px-4 py-3 font-mono text-xs">{cn.invoice?.invoiceNumber}</td>
                    <td className="px-4 py-3">{cn.invoice?.guestName}</td>
                    <td className="px-4 py-3">{cn.reason}</td>
                    <td className="px-4 py-3 font-semibold">₹{Number(cn.amount).toLocaleString("en-IN")}</td>
                    <td className="px-4 py-3 text-xs">{new Date(cn.issuedAt).toLocaleDateString("en-IN")}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="bg-white rounded-2xl border shadow-sm overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-navy-700 text-gold-100">
              <tr>
                {["Invoice No.", "Date", "Guest", "Room", "Nights", "Taxable (₹)", "GST (₹)", "Total (₹)", "Payment", "Actions"].map((h) => (
                  <th key={h} className="px-4 py-3 text-left font-medium text-xs uppercase tracking-wide">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={10} className="px-4 py-10 text-center text-muted-foreground">Loading invoices…</td>
                </tr>
              ) : filteredInvoices.length === 0 ? (
                <tr>
                  <td colSpan={10} className="px-4 py-12 text-center text-muted-foreground">
                    No invoices found. Click &ldquo;Generate Invoice&rdquo; after checking in a guest.
                  </td>
                </tr>
              ) : (
                filteredInvoices.map((inv) => {
                  const paidSum = (inv.payments ?? []).reduce((s: number, p: any) => s + Number(p.amount), 0);
                  const balance = Math.max(0, Number(inv.grandTotal) - paidSum);
                  return (
                    <tr key={inv.id} className="border-b hover:bg-gray-50">
                      <td className="px-4 py-3 font-mono text-xs font-semibold text-navy-700">{inv.invoiceNumber}</td>
                      <td className="px-4 py-3 text-xs">{new Date(inv.invoiceDate).toLocaleDateString("en-IN")}</td>
                      <td className="px-4 py-3">
                        <div className="font-medium">{inv.guestName}</div>
                        <div className="text-xs text-muted-foreground">{inv.guestMobile}</div>
                      </td>
                      <td className="px-4 py-3 text-xs">
                        {inv.reservation?.room?.number ?? "—"} · {inv.reservation?.room?.roomType?.name ?? ""}
                      </td>
                      <td className="px-4 py-3">{inv.reservation?.totalNights ?? "—"}</td>
                      <td className="px-4 py-3">{Number(inv.taxableAmount).toLocaleString("en-IN", { minimumFractionDigits: 2 })}</td>
                      <td className="px-4 py-3">{Number(inv.totalGst).toLocaleString("en-IN", { minimumFractionDigits: 2 })}</td>
                      <td className="px-4 py-3 font-semibold">{Number(inv.grandTotal).toLocaleString("en-IN", { minimumFractionDigits: 2 })}</td>
                      <td className="px-4 py-3">
                        <span
                          className={`px-2 py-0.5 rounded-full text-xs font-medium ${
                            inv.paymentStatus === "PAID"
                              ? "badge-available"
                              : inv.paymentStatus === "PARTIAL"
                              ? "badge-reserved"
                              : "badge-dirty"
                          }`}
                        >
                          {inv.paymentStatus}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex gap-3 items-center text-xs">
                          <button
                            type="button"
                            onClick={() => setSelectedInvoice(inv)}
                            className="text-navy-600 hover:underline flex items-center gap-1 font-medium"
                          >
                            <FileText size={12} /> View / Print
                          </button>
                          {balance > 0 && inv.paymentStatus !== "PAID" && (
                            <button
                              type="button"
                              onClick={() => {
                                setPayInvoice(inv);
                                setPayAmount(balance);
                                setPayMode("UPI");
                                setTxnId("");
                              }}
                              className="text-emerald-700 hover:underline flex items-center gap-1 font-medium"
                            >
                              <IndianRupee size={12} /> Pay
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* Generate Invoice Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <form onSubmit={handleGenerateInvoice} className="bg-white rounded-2xl shadow-xl max-w-md w-full p-6 space-y-4">
            <div className="flex items-center justify-between border-b pb-3">
              <h3 className="font-serif text-lg text-navy-700 font-bold">Issue Tax Invoice</h3>
              <button type="button" onClick={() => setShowCreateModal(false)} className="p-1 hover:bg-gray-100 rounded-lg">
                <X size={18} />
              </button>
            </div>
            {unbilled.length === 0 ? (
              <p className="text-sm text-muted-foreground py-4">
                All active or checked-out reservations already have invoices issued.
              </p>
            ) : (
              <div>
                <label className="block text-xs font-medium text-muted-foreground mb-1">Select Stay / Reservation *</label>
                <select
                  value={selectedResId}
                  onChange={(e) => setSelectedResId(e.target.value)}
                  className="w-full border rounded-lg px-3 py-2 text-sm bg-white"
                  required
                >
                  <option value="">Choose reservation…</option>
                  {unbilled.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.bookingRef} · Room {r.room.number} · {r.guest.name} ({r.totalNights}N)
                    </option>
                  ))}
                </select>
              </div>
            )}
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setShowCreateModal(false)} className="px-4 py-2 border rounded-lg text-sm">
                Close
              </button>
              {unbilled.length > 0 && (
                <button type="submit" className="px-5 py-2 bg-navy-700 text-white rounded-lg text-sm font-medium">
                  Generate GST Invoice
                </button>
              )}
            </div>
          </form>
        </div>
      )}

      {/* Record Payment Modal */}
      {payInvoice && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <form onSubmit={handleRecordPayment} className="bg-white rounded-2xl shadow-xl max-w-md w-full p-6 space-y-4">
            <div className="flex items-center justify-between border-b pb-3">
              <h3 className="font-serif text-lg text-navy-700 font-bold">
                Record Payment · {payInvoice.invoiceNumber}
              </h3>
              <button type="button" onClick={() => setPayInvoice(null)} className="p-1 hover:bg-gray-100 rounded-lg">
                <X size={18} />
              </button>
            </div>
            <div>
              <label className="block text-xs font-medium text-muted-foreground mb-1">Amount (₹) *</label>
              <input
                type="number"
                required
                min={1}
                step="0.01"
                value={payAmount}
                onChange={(e) => setPayAmount(Number(e.target.value))}
                className="w-full border rounded-lg px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-muted-foreground mb-1">Payment Mode *</label>
              <select
                value={payMode}
                onChange={(e) => setPayMode(e.target.value)}
                className="w-full border rounded-lg px-3 py-2 text-sm bg-white"
              >
                <option value="UPI">UPI</option>
                <option value="CASH">Cash</option>
                <option value="CARD">Card</option>
                <option value="BANK_TRANSFER">Bank Transfer</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-muted-foreground mb-1">Transaction / UTR Reference</label>
              <input
                type="text"
                value={txnId}
                onChange={(e) => setTxnId(e.target.value)}
                placeholder="Optional UPI / Card ref"
                className="w-full border rounded-lg px-3 py-2 text-sm font-mono"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setPayInvoice(null)} className="px-4 py-2 border rounded-lg text-sm">
                Cancel
              </button>
              <button type="submit" className="px-5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-sm font-medium">
                Confirm Payment
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Invoice PDF / Print Preview Modal */}
      {selectedInvoice && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl shadow-2xl max-w-4xl w-full max-h-[92vh] flex flex-col">
            <div className="flex items-center justify-between p-4 border-b">
              <h3 className="font-serif text-lg text-navy-700 font-bold">
                Tax Invoice Preview · {selectedInvoice.invoiceNumber}
              </h3>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handlePrintInvoice}
                  className="bg-navy-700 hover:bg-navy-800 text-white text-xs px-4 py-2 rounded-lg flex items-center gap-1.5"
                >
                  <Printer size={14} /> Print / Save PDF
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedInvoice(null)}
                  className="p-1.5 hover:bg-gray-100 rounded-lg"
                >
                  <X size={18} />
                </button>
              </div>
            </div>
            <div className="overflow-y-auto p-4 bg-gray-100">
              <InvoicePDF invoice={selectedInvoice} />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function BillingPage() {
  return (
    <Suspense fallback={<div className="py-12 text-center text-muted-foreground">Loading billing…</div>}>
      <BillingContent />
    </Suspense>
  );
}
