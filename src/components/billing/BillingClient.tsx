"use client";

import { useState, useCallback, useEffect } from "react";
import { FileText, Download, Plus, IndianRupee, Printer, X, Pencil, Trash2, FileDown } from "lucide-react";
import { toast } from "sonner";
import InvoicePDF from "@/components/billing/InvoicePDF";
import { InvoiceEditorModal } from "@/components/billing/InvoiceEditorModal";
import { DataTable, DataColumn } from "@/components/ui/DataTable";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { apiFetchJson } from "@/lib/net/api-fetch";
import { downloadInvoicePdf, printInvoiceElementById } from "@/lib/pdf/invoice-pdf";

const TABS = [
  { id: "ALL",          label: "All Invoices" },
  { id: "PAID",         label: "Paid" },
  { id: "PENDING",      label: "Pending" },
  { id: "PARTIAL",      label: "Partial" },
  { id: "CREDIT_NOTES", label: "Credit Notes" },
];

export default function BillingClient({
  initialInvoices,
  initialUnbilled,
  initialCreditNotes,
  initialInvoiceId,
  initialAutoPrint = false,
}: {
  initialInvoices: any[];
  initialUnbilled: any[];
  initialCreditNotes: any[];
  initialInvoiceId?: string;
  initialAutoPrint?: boolean;
}) {
  const [tab, setTab] = useState("ALL");
  const [invoices, setInvoices] = useState<any[]>(initialInvoices);
  const [unbilled, setUnbilled] = useState<any[]>(initialUnbilled);
  const [creditNotes, setCreditNotes] = useState<any[]>(initialCreditNotes);
  const [loading, setLoading] = useState(false);

  const [selectedInvoice, setSelectedInvoice] = useState<any>(() =>
    initialInvoiceId ? initialInvoices.find((i: any) => i.id === initialInvoiceId) ?? null : null
  );
  const [pendingAutoPrintId, setPendingAutoPrintId] = useState<string | null>(
    initialAutoPrint && initialInvoiceId ? initialInvoiceId : null
  );
  const [autoDownloadOnCreate, setAutoDownloadOnCreate] = useState(true);
  const [editingInvoice, setEditingInvoice] = useState<any | "NEW" | null>(null);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [selectedResId, setSelectedResId] = useState("");
  const [payInvoice, setPayInvoice] = useState<any>(null);
  const [payAmount, setPayAmount] = useState(0);
  const [payMode, setPayMode] = useState("UPI");
  const [txnId, setTxnId] = useState("");

  useEffect(() => {
    try {
      const savedPref = localStorage.getItem("rh_auto_invoice_output");
      if (savedPref !== null) setAutoDownloadOnCreate(savedPref === "true");
    } catch {
      // ignore storage errors
    }
  }, []);

  useEffect(() => {
    setInvoices(initialInvoices);
    setUnbilled(initialUnbilled);
    setCreditNotes(initialCreditNotes);
    if (initialInvoiceId && !selectedInvoice) {
      const found = initialInvoices.find((i: any) => i.id === initialInvoiceId);
      if (found) setSelectedInvoice(found);
    }
  }, [initialInvoices, initialUnbilled, initialCreditNotes, initialInvoiceId, selectedInvoice]);

  // Trigger print automatically right after the newly created invoice mounts inside #printable-invoice
  useEffect(() => {
    if (!pendingAutoPrintId || selectedInvoice?.id !== pendingAutoPrintId) return;
    const invNo = selectedInvoice.invoiceNumber;
    const timer = setTimeout(() => {
      const opened = printInvoiceElementById("printable-invoice", invNo);
      if (!opened) {
        toast.info("PDF downloaded. Allow popups to auto-open Print, or click Print above.");
      }
      setPendingAutoPrintId(null);
    }, 180);
    return () => clearTimeout(timer);
  }, [pendingAutoPrintId, selectedInvoice]);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const { res, data } = await apiFetchJson<any>("/api/billing", { cache: "no-store" });
      if (res.ok && data) {
        setInvoices(data.invoices ?? []);
        setUnbilled(data.unbilledReservations ?? []);
        setCreditNotes(data.creditNotes ?? []);
        window.dispatchEvent(new Event("rh:refresh-alerts"));
      } else {
        toast.error(data?.message ?? "Failed to refresh billing data");
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Network error loading invoices");
    } finally {
      setLoading(false);
    }
  }, []);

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

  const triggerCreatedInvoiceActions = useCallback(
    async (inv: any) => {
      setSelectedInvoice(inv);
      if (!autoDownloadOnCreate) return;
      try {
        const fileName = await downloadInvoicePdf(inv);
        toast.success(`Downloaded ${fileName} & opening print dialog…`);
      } catch {
        toast.error("Auto PDF download failed — use Download PDF button in preview.");
      }
      setPendingAutoPrintId(inv.id);
    },
    [autoDownloadOnCreate]
  );

  const handleGenerateInvoice = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedResId) return;
    try {
      const { res, data: j } = await apiFetchJson<any>("/api/billing", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reservationId: selectedResId }),
      });
      if (!res.ok) {
        toast.error(j?.message ?? "Could not issue invoice");
        return;
      }
      toast.success(`Issued invoice ${j.invoiceNumber}`);
      setShowCreateModal(false);
      await triggerCreatedInvoiceActions(j);
      load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Network error issuing invoice");
    }
  };

  const handleDeleteInvoice = async (inv: any) => {
    try {
      const { res, data: j } = await apiFetchJson<any>(`/api/billing/${inv.id}`, {
        method: "DELETE",
      });
      if (!res.ok) {
        toast.error(j?.message ?? "Delete failed");
        return;
      }
      toast.success(`Deleted invoice ${inv.invoiceNumber}`);
      if (selectedInvoice?.id === inv.id) setSelectedInvoice(null);
      load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Network error deleting invoice");
    }
  };

  const handleRecordPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!payInvoice) return;
    try {
      const { res, data: j } = await apiFetchJson<any>(`/api/billing/${payInvoice.id}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          amount: payAmount,
          mode: payMode,
          transactionId: txnId || undefined,
        }),
      });
      if (!res.ok) {
        toast.error(j?.message ?? "Payment failed");
        return;
      }
      toast.success(`Payment recorded (${j.paymentStatus})`);
      setPayInvoice(null);
      load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Network error recording payment");
    }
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
    const opened = printInvoiceElementById("printable-invoice", selectedInvoice?.invoiceNumber);
    if (!opened) {
      toast.error("Please allow popups for this site to open the print window.");
    }
  };

  const handleDownloadPdf = async (inv: any) => {
    try {
      const fileName = await downloadInvoicePdf(inv);
      toast.success(`Downloaded ${fileName}`);
    } catch {
      toast.error("Could not generate PDF");
    }
  };

  const invoiceColumns: DataColumn<any>[] = [
    {
      key: "invNo",
      header: "Invoice No.",
      render: (inv) => (
        <span className="font-mono text-xs font-bold text-navy-700 tabular-nums">
          {inv.invoiceNumber}
        </span>
      ),
    },
    {
      key: "date",
      header: "Date",
      render: (inv) => (
        <span className="text-xs tabular-nums text-slate-600">
          {new Date(inv.invoiceDate).toLocaleDateString("en-IN")}
        </span>
      ),
    },
    {
      key: "guest",
      header: "Guest",
      render: (inv) => (
        <div>
          <div className="font-semibold text-slate-900">{inv.guestName}</div>
          <div className="text-xs text-slate-500 tabular-nums">{inv.guestMobile}</div>
        </div>
      ),
    },
    {
      key: "room",
      header: "Room / Stay",
      render: (inv) => (
        <span className="text-xs text-slate-700">
          <strong className="tabular-nums">{inv.reservation?.room?.number ?? "Custom"}</strong>
          {inv.reservation?.totalNights ? ` · ${inv.reservation.totalNights}N` : ""}
        </span>
      ),
    },
    {
      key: "taxable",
      header: "Taxable (₹)",
      align: "right",
      render: (inv) => Number(inv.taxableAmount).toLocaleString("en-IN", { minimumFractionDigits: 2 }),
    },
    {
      key: "gst",
      header: "GST (₹)",
      align: "right",
      render: (inv) => Number(inv.totalGst).toLocaleString("en-IN", { minimumFractionDigits: 2 }),
    },
    {
      key: "total",
      header: "Grand Total (₹)",
      align: "right",
      render: (inv) => (
        <span className="font-bold text-slate-900">
          ₹{Number(inv.grandTotal).toLocaleString("en-IN", { minimumFractionDigits: 2 })}
        </span>
      ),
    },
    {
      key: "status",
      header: "Payment",
      render: (inv) => <StatusBadge status={inv.paymentStatus} dot />,
    },
    {
      key: "actions",
      header: "Actions",
      align: "right",
      render: (inv) => {
        const paidSum = (inv.payments ?? []).reduce((s: number, p: any) => s + Number(p.amount), 0);
        const balance = Math.max(0, Number(inv.grandTotal) - paidSum);
        return (
          <div className="flex justify-end gap-2.5 text-xs">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setSelectedInvoice(inv);
              }}
              className="text-navy-700 hover:underline inline-flex items-center gap-1 font-semibold"
            >
              <FileText size={12} /> View
            </button>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                handleDownloadPdf(inv);
              }}
              className="text-navy-700 hover:underline inline-flex items-center gap-1 font-semibold"
              title="Download PDF"
            >
              <FileDown size={12} /> PDF
            </button>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setEditingInvoice(inv);
              }}
              className="text-slate-700 hover:text-navy-700 hover:underline inline-flex items-center gap-1 font-semibold"
            >
              <Pencil size={12} /> Edit
            </button>
            {balance > 0 && inv.paymentStatus !== "PAID" && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setPayInvoice(inv);
                  setPayAmount(balance);
                  setPayMode("UPI");
                  setTxnId("");
                }}
                className="text-emerald-700 hover:underline inline-flex items-center gap-1 font-semibold"
              >
                <IndianRupee size={12} /> Pay
              </button>
            )}
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                handleDeleteInvoice(inv);
              }}
              className="text-rose-600 hover:underline inline-flex items-center gap-1"
              title="Delete Invoice"
            >
              <Trash2 size={12} />
            </button>
          </div>
        );
      },
    },
  ];

  const creditColumns: DataColumn<any>[] = [
    {
      key: "cn",
      header: "Credit Note No.",
      render: (cn) => <span className="font-mono text-xs font-semibold tabular-nums">{cn.creditNoteNumber}</span>,
    },
    {
      key: "inv",
      header: "Against Invoice",
      render: (cn) => <span className="font-mono text-xs tabular-nums">{cn.invoice?.invoiceNumber}</span>,
    },
    { key: "guest", header: "Guest", render: (cn) => cn.invoice?.guestName },
    { key: "reason", header: "Reason", render: (cn) => cn.reason },
    {
      key: "amt",
      header: "Amount (₹)",
      align: "right",
      render: (cn) => `₹${Number(cn.amount).toLocaleString("en-IN", { minimumFractionDigits: 2 })}`,
    },
    {
      key: "date",
      header: "Issued At",
      render: (cn) => <span className="text-xs tabular-nums">{new Date(cn.issuedAt).toLocaleDateString("en-IN")}</span>,
    },
  ];

  return (
    <div className="space-y-5 animate-fade-in">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-serif text-2xl font-bold text-slate-900">Billing &amp; Tax Invoices</h1>
          <p className="text-slate-500 text-sm">
            Auto-generated and editable GST tax invoices matching The Royal Heritage template
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <label className="inline-flex items-center gap-2 text-xs text-slate-600 bg-white border border-slate-200 rounded-lg px-3 py-2 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={autoDownloadOnCreate}
              onChange={(e) => {
                const next = e.target.checked;
                setAutoDownloadOnCreate(next);
                try {
                  localStorage.setItem("rh_auto_invoice_output", String(next));
                } catch {
                  // ignore storage errors
                }
              }}
              className="accent-navy-700"
            />
            Auto PDF &amp; Print on create
          </label>
          <button type="button" onClick={handleExportExcel} className="btn-secondary text-xs">
            <Download size={14} /> Export Excel
          </button>
          <button
            type="button"
            onClick={() => setEditingInvoice("NEW")}
            className="btn-secondary text-xs"
          >
            <Pencil size={13} /> Custom Invoice
          </button>
          <button
            type="button"
            onClick={() => {
              setSelectedResId(unbilled[0]?.id ?? "");
              setShowCreateModal(true);
            }}
            className="btn-primary text-xs"
          >
            <Plus size={14} /> From Reservation
          </button>
        </div>
      </div>

      {/* Quick stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {[
          { label: "Today's Invoiced", value: `₹${todayRevenue.toLocaleString("en-IN")}`, accent: "border-t-emerald-500", vColor: "text-emerald-700" },
          { label: "Pending Balance",  value: `₹${pendingTotal.toLocaleString("en-IN")}`,  accent: "border-t-amber-500",   vColor: "text-amber-700" },
          { label: "This Month",       value: `₹${monthRevenue.toLocaleString("en-IN")}`,  accent: "border-t-navy-600",    vColor: "text-slate-900" },
          { label: "Invoices Issued",  value: String(invoices.length),                      accent: "border-t-blue-500",    vColor: "text-slate-900" },
        ].map((s) => (
          <div key={s.label} className={`kpi-card border-t-2 ${s.accent}`}>
            <span className="kpi-label">{s.label}</span>
            <span className={`kpi-value text-xl tabular-nums ${s.vColor}`}>{s.value}</span>
          </div>
        ))}
      </div>

      {/* Tabs */}
      <div className="flex gap-1 bg-slate-100 border border-slate-200 p-1 rounded-lg w-fit flex-wrap">
        {TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`px-3.5 py-1.5 text-xs rounded-md transition-colors ${
              tab === t.id
                ? "bg-white shadow-sm font-semibold text-navy-800"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === "CREDIT_NOTES" ? (
        <DataTable
          columns={creditColumns}
          data={creditNotes}
          rowKey={(cn) => cn.id}
          loading={loading}
          emptyTitle="No credit notes issued"
          emptyDescription="Credit notes issued against adjusted invoices will appear here."
        />
      ) : (
        <DataTable
          columns={invoiceColumns}
          data={filteredInvoices}
          rowKey={(inv) => inv.id}
          loading={loading}
          onRowClick={(inv) => setSelectedInvoice(inv)}
          emptyTitle="No invoices found"
          emptyDescription="Create a custom invoice or generate one directly from an active reservation."
          emptyActionLabel="+ Create Custom Invoice"
          onEmptyAction={() => setEditingInvoice("NEW")}
        />
      )}

      {/* Generate from Reservation Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <form onSubmit={handleGenerateInvoice} className="bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-md w-full p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="font-serif text-lg text-slate-900 font-bold">Issue Tax Invoice from Stay</h3>
              <button type="button" onClick={() => setShowCreateModal(false)} className="p-1 hover:bg-slate-100 rounded-lg">
                <X size={18} />
              </button>
            </div>
            {unbilled.length === 0 ? (
              <p className="text-sm text-slate-500 py-4">
                All active or checked-out reservations already have invoices. Use <strong>Custom Invoice</strong> to create a standalone bill anytime.
              </p>
            ) : (
              <div>
                <label className="form-label">Select Stay / Reservation *</label>
                <select
                  value={selectedResId}
                  onChange={(e) => setSelectedResId(e.target.value)}
                  className="form-input"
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
              <button type="button" onClick={() => setShowCreateModal(false)} className="btn-secondary text-xs">
                Close
              </button>
              {unbilled.length > 0 && (
                <button type="submit" className="btn-primary text-xs">
                  Generate GST Invoice
                </button>
              )}
            </div>
          </form>
        </div>
      )}

      {/* Record Payment Modal */}
      {payInvoice && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <form onSubmit={handleRecordPayment} className="bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-md w-full p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="font-serif text-lg text-slate-900 font-bold">
                Collect Payment · {payInvoice.invoiceNumber}
              </h3>
              <button type="button" onClick={() => setPayInvoice(null)} className="p-1 hover:bg-slate-100 rounded-lg">
                <X size={18} />
              </button>
            </div>
            <div>
              <label className="form-label">Amount (₹) *</label>
              <input
                type="number"
                required
                min={1}
                step="0.01"
                value={payAmount}
                onChange={(e) => setPayAmount(Number(e.target.value))}
                className="form-input tabular-nums"
              />
            </div>
            <div>
              <label className="form-label">Payment Mode *</label>
              <select
                value={payMode}
                onChange={(e) => setPayMode(e.target.value)}
                className="form-input"
              >
                <option value="UPI">UPI</option>
                <option value="CASH">Cash</option>
                <option value="CARD">Card</option>
                <option value="BANK_TRANSFER">Bank Transfer</option>
              </select>
            </div>
            <div>
              <label className="form-label">Transaction / UTR Reference</label>
              <input
                type="text"
                value={txnId}
                onChange={(e) => setTxnId(e.target.value)}
                placeholder="Optional UPI / Card ref"
                className="form-input font-mono"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setPayInvoice(null)} className="btn-secondary text-xs">
                Cancel
              </button>
              <button type="submit" className="bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-2 rounded-lg text-xs font-semibold">
                Confirm Payment
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Invoice Preview Modal with Direct Edit Button */}
      {selectedInvoice && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-4xl w-full max-h-[92vh] flex flex-col">
            <div className="flex items-center justify-between p-4 border-b border-slate-200">
              <div>
                <h3 className="font-serif text-lg text-slate-900 font-bold">
                  Tax Invoice · {selectedInvoice.invoiceNumber}
                </h3>
                <p className="text-xs text-slate-500 tabular-nums">
                  Taxable ₹{Number(selectedInvoice.taxableAmount).toLocaleString("en-IN")} · GST ₹{Number(selectedInvoice.totalGst).toLocaleString("en-IN")} · Grand Total ₹{Number(selectedInvoice.grandTotal).toLocaleString("en-IN")}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setEditingInvoice(selectedInvoice);
                    setSelectedInvoice(null);
                  }}
                  className="btn-secondary text-xs"
                >
                  <Pencil size={13} /> Edit Numbers / Items
                </button>
                <button
                  type="button"
                  onClick={() => handleDownloadPdf(selectedInvoice)}
                  className="btn-secondary text-xs"
                >
                  <FileDown size={14} /> Download PDF
                </button>
                <button type="button" onClick={handlePrintInvoice} className="btn-primary text-xs">
                  <Printer size={14} /> Print
                </button>
                <button type="button" onClick={() => setSelectedInvoice(null)} className="p-1.5 hover:bg-slate-100 rounded-lg">
                  <X size={18} />
                </button>
              </div>
            </div>
            <div className="overflow-y-auto p-4 bg-slate-100">
              <InvoicePDF invoice={selectedInvoice} />
            </div>
          </div>
        </div>
      )}

      {/* Full Invoice Editor Modal */}
      {editingInvoice && (
        <InvoiceEditorModal
          invoice={editingInvoice === "NEW" ? null : editingInvoice}
          onClose={() => setEditingInvoice(null)}
          onSaved={async (saved, isNew) => {
            setEditingInvoice(null);
            if (isNew) {
              await triggerCreatedInvoiceActions(saved);
            } else {
              setSelectedInvoice(saved);
            }
            load();
          }}
        />
      )}
    </div>
  );
}
