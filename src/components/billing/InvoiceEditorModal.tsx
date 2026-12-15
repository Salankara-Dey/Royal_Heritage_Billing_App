"use client";

import { useState, useEffect } from "react";
import { X, Plus, Trash2, Calculator, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { amountInWords, computeGst } from "@/lib/utils/gst";

interface LineDraft {
  description: string;
  quantity: number;
  unitRate: number;
  gstRatePercent: number;
  amount: number;
}

interface Props {
  invoice: any | null; // null = create new custom invoice
  onClose: () => void;
  onSaved: (savedInvoice: any, isNew: boolean) => void;
}

function parseJson<T>(raw?: string | null): Partial<T> {
  if (!raw) return {};
  try {
    return JSON.parse(raw) as Partial<T>;
  } catch {
    return {};
  }
}

export function InvoiceEditorModal({ invoice, onClose, onSaved }: Props) {
  const isEdit = Boolean(invoice?.id);
  const stayRaw = parseJson<{
    checkInDate?: string;
    checkOutDate?: string;
    totalStay?: string;
    roomNo?: string;
    roomType?: string;
    numGuests?: string;
    bookingRef?: string;
  }>(invoice?.stayDetailsJson);

  const payRaw = parseJson<{
    mode?: string;
    transactionId?: string;
    paymentDate?: string;
    bankDetails?: string;
  }>(invoice?.paymentDetailsJson);

  const [saving, setSaving] = useState(false);

  // Header & Metadata
  const [invoiceNumber, setInvoiceNumber] = useState(invoice?.invoiceNumber ?? "");
  const [invoiceDate, setInvoiceDate] = useState(
    invoice?.invoiceDate
      ? new Date(invoice.invoiceDate).toISOString().slice(0, 10)
      : new Date().toISOString().slice(0, 10)
  );
  const [placeOfSupply, setPlaceOfSupply] = useState(invoice?.placeOfSupply ?? "Odisha");
  const [reverseCharge, setReverseCharge] = useState(Boolean(invoice?.reverseCharge));
  const [invoiceType, setInvoiceType] = useState(invoice?.invoiceType ?? "Accommodation Invoice");
  const [paymentStatus, setPaymentStatus] = useState(invoice?.paymentStatus ?? "PENDING");

  // Guest
  const [guestName, setGuestName] = useState(invoice?.guestName ?? "");
  const [guestMobile, setGuestMobile] = useState(invoice?.guestMobile ?? "");
  const [guestAddress, setGuestAddress] = useState(invoice?.guestAddress ?? "");
  const [guestGstin, setGuestGstin] = useState(invoice?.guestGstin ?? "");

  // Stay
  const r = invoice?.reservation;
  const [checkInDate, setCheckInDate] = useState(
    stayRaw.checkInDate ?? (r?.checkInDate ? new Date(r.checkInDate).toISOString().slice(0, 10) : "")
  );
  const [checkOutDate, setCheckOutDate] = useState(
    stayRaw.checkOutDate ?? (r?.checkOutDate ? new Date(r.checkOutDate).toISOString().slice(0, 10) : "")
  );
  const [totalStay, setTotalStay] = useState(
    stayRaw.totalStay ?? (r?.totalNights ? `${r.totalNights} Night${r.totalNights > 1 ? "s" : ""}` : "")
  );
  const [roomNo, setRoomNo] = useState(stayRaw.roomNo ?? r?.room?.number ?? "");
  const [roomType, setRoomType] = useState(stayRaw.roomType ?? r?.room?.roomType?.name ?? "");
  const [numGuests, setNumGuests] = useState(
    stayRaw.numGuests ?? (r?.numGuests !== undefined ? String(r.numGuests) : "1")
  );
  const [bookingRef, setBookingRef] = useState(stayRaw.bookingRef ?? r?.bookingRef ?? "");

  // Payment details snapshot
  const lastPay = invoice?.payments?.[0];
  const [payMode, setPayMode] = useState(
    payRaw.mode ?? (lastPay ? lastPay.mode.replace(/_/g, " ") : "")
  );
  const [payTxn, setPayTxn] = useState(payRaw.transactionId ?? lastPay?.transactionId ?? "");
  const [payDate, setPayDate] = useState(
    payRaw.paymentDate ?? (lastPay?.paidAt ? new Date(lastPay.paidAt).toISOString().slice(0, 10) : "")
  );
  const [payBank, setPayBank] = useState(payRaw.bankDetails ?? lastPay?.bankReference ?? "");

  // Line items
  const [lineItems, setLineItems] = useState<LineDraft[]>(() => {
    if (invoice?.lineItems?.length) {
      return invoice.lineItems.map((l: any) => ({
        description: l.description,
        quantity: Number(l.quantity),
        unitRate: Number(l.unitRate),
        gstRatePercent: Number(l.gstRatePercent),
        amount: Number(l.amount),
      }));
    }
    return [{ description: "Room Tariff", quantity: 1, unitRate: 1400, gstRatePercent: 5, amount: 1400 }];
  });

  // Totals (auto or manually adjustable)
  const [autoCalc, setAutoCalc] = useState(!isEdit);
  const [isInterState, setIsInterState] = useState(Number(invoice?.igstAmount ?? 0) > 0);
  const [taxableAmount, setTaxableAmount] = useState(Number(invoice?.taxableAmount ?? 1400));
  const [cgstAmount, setCgstAmount] = useState(Number(invoice?.cgstAmount ?? 35));
  const [sgstAmount, setSgstAmount] = useState(Number(invoice?.sgstAmount ?? 35));
  const [igstAmount, setIgstAmount] = useState(Number(invoice?.igstAmount ?? 0));
  const [grandTotal, setGrandTotal] = useState(Number(invoice?.grandTotal ?? 1470));
  const [words, setWords] = useState(invoice?.amountInWords ?? amountInWords(1470));

  const recalculate = (lines: LineDraft[], interState: boolean) => {
    const taxable = Math.round(lines.reduce((s, l) => s + Number(l.amount || 0), 0) * 100) / 100;
    let cgst = 0;
    let sgst = 0;
    let igst = 0;
    for (const l of lines) {
      const g = computeGst(Number(l.amount || 0), Number(l.gstRatePercent || 0), interState);
      cgst += g.cgstAmount;
      sgst += g.sgstAmount;
      igst += g.igstAmount;
    }
    cgst = Math.round(cgst * 100) / 100;
    sgst = Math.round(sgst * 100) / 100;
    igst = Math.round(igst * 100) / 100;
    const total = Math.round((taxable + cgst + sgst + igst) * 100) / 100;

    setTaxableAmount(taxable);
    setCgstAmount(cgst);
    setSgstAmount(sgst);
    setIgstAmount(igst);
    setGrandTotal(total);
    setWords(amountInWords(total));
  };

  useEffect(() => {
    if (autoCalc) {
      recalculate(lineItems, isInterState);
    }
  }, [autoCalc, lineItems, isInterState]);

  const updateLine = (idx: number, patch: Partial<LineDraft>) => {
    setLineItems((prev) =>
      prev.map((l, i) => {
        if (i !== idx) return l;
        const next = { ...l, ...patch };
        if (patch.quantity !== undefined || patch.unitRate !== undefined) {
          next.amount = Math.round(Number(next.quantity) * Number(next.unitRate) * 100) / 100;
        }
        return next;
      })
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!guestName.trim()) {
      toast.error("Guest Name is required");
      return;
    }
    if (lineItems.length === 0) {
      toast.error("At least one line item is required");
      return;
    }

    setSaving(true);
    try {
      const computedLines = lineItems.map((l) => {
        const g = computeGst(Number(l.amount), Number(l.gstRatePercent), isInterState);
        return {
          ...l,
          cgst: g.cgstAmount,
          sgst: g.sgstAmount,
          igst: g.igstAmount,
        };
      });

      const totalGst = Math.round((Number(cgstAmount) + Number(sgstAmount) + Number(igstAmount)) * 100) / 100;

      const payload = {
        invoiceNumber,
        invoiceDate,
        placeOfSupply,
        reverseCharge,
        invoiceType,
        paymentStatus,
        guestName,
        guestMobile,
        guestAddress,
        guestGstin,
        stayDetails: {
          checkInDate,
          checkOutDate,
          totalStay,
          roomNo,
          roomType,
          numGuests,
          bookingRef,
        },
        paymentDetails: {
          mode: payMode,
          transactionId: payTxn,
          paymentDate: payDate,
          bankDetails: payBank,
        },
        lineItems: computedLines,
        isInterState,
        taxableAmount: Number(taxableAmount),
        cgstAmount: Number(cgstAmount),
        sgstAmount: Number(sgstAmount),
        igstAmount: Number(igstAmount),
        totalGst,
        grandTotal: Number(grandTotal),
        amountInWords: words || amountInWords(Number(grandTotal)),
      };

      const res = await fetch(
        isEdit ? `/api/billing/${invoice.id}` : "/api/billing",
        {
          method: isEdit ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(isEdit ? payload : { customInvoice: payload }),
        }
      );
      const saved = await res.json();
      if (!res.ok) {
        toast.error(saved.message ?? "Failed to save invoice");
        return;
      }

      toast.success(
        isEdit
          ? `Invoice ${saved.invoiceNumber} updated`
          : `Custom invoice ${saved.invoiceNumber} created`
      );
      onSaved(saved, !isEdit);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4 overflow-y-auto">
      <form
        onSubmit={handleSubmit}
        className="bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-5xl w-full max-h-[92vh] flex flex-col"
      >
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between bg-slate-50 rounded-t-2xl">
          <div>
            <h2 className="font-serif text-lg font-bold text-slate-900">
              {isEdit ? `Edit Tax Invoice · ${invoice.invoiceNumber}` : "Create Custom Tax Invoice"}
            </h2>
            <p className="text-xs text-slate-500">
              Adjust any guest field, stay info, line items, GST numbers, or totals freely
            </p>
          </div>
          <button type="button" onClick={onClose} className="p-1.5 hover:bg-slate-200/70 rounded-lg">
            <X size={18} />
          </button>
        </div>

        {/* Scrollable Form Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6 text-xs">
          {/* 1. Invoice Metadata */}
          <section className="space-y-3">
            <h3 className="font-semibold uppercase tracking-wider text-slate-500">Invoice Details</h3>
            <div className="grid grid-cols-2 md:grid-cols-6 gap-3">
              <div>
                <label className="form-label">Invoice No.</label>
                <input value={invoiceNumber} onChange={(e) => setInvoiceNumber(e.target.value)} placeholder="Auto (RH/...)" className="form-input font-mono" />
              </div>
              <div>
                <label className="form-label">Invoice Date</label>
                <input type="date" value={invoiceDate} onChange={(e) => setInvoiceDate(e.target.value)} className="form-input" />
              </div>
              <div>
                <label className="form-label">Place of Supply</label>
                <input value={placeOfSupply} onChange={(e) => setPlaceOfSupply(e.target.value)} className="form-input" />
              </div>
              <div>
                <label className="form-label">Reverse Charge</label>
                <select value={reverseCharge ? "YES" : "NO"} onChange={(e) => setReverseCharge(e.target.value === "YES")} className="form-input">
                  <option value="NO">N.A.</option>
                  <option value="YES">Yes</option>
                </select>
              </div>
              <div>
                <label className="form-label">Invoice Type</label>
                <input value={invoiceType} onChange={(e) => setInvoiceType(e.target.value)} className="form-input" />
              </div>
              <div>
                <label className="form-label">Status</label>
                <select value={paymentStatus} onChange={(e) => setPaymentStatus(e.target.value)} className="form-input">
                  <option value="PENDING">PENDING</option>
                  <option value="PARTIAL">PARTIAL</option>
                  <option value="PAID">PAID</option>
                  <option value="REFUNDED">REFUNDED</option>
                </select>
              </div>
            </div>
          </section>

          {/* 2. Guest + Stay Details */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <section className="rounded-xl border border-slate-200 p-4 space-y-3">
              <h3 className="font-semibold uppercase tracking-wider text-slate-500">Bill To (Guest Details)</h3>
              <div className="grid grid-cols-2 gap-3">
                <div className="col-span-2">
                  <label className="form-label">Guest Name *</label>
                  <input required value={guestName} onChange={(e) => setGuestName(e.target.value)} className="form-input" />
                </div>
                <div>
                  <label className="form-label">Mobile</label>
                  <input value={guestMobile} onChange={(e) => setGuestMobile(e.target.value)} className="form-input tabular-nums" />
                </div>
                <div>
                  <label className="form-label">Guest GSTIN</label>
                  <input value={guestGstin} onChange={(e) => setGuestGstin(e.target.value.toUpperCase())} className="form-input font-mono" />
                </div>
                <div className="col-span-2">
                  <label className="form-label">Address</label>
                  <textarea rows={2} value={guestAddress} onChange={(e) => setGuestAddress(e.target.value)} className="form-input" />
                </div>
              </div>
            </section>

            <section className="rounded-xl border border-slate-200 p-4 space-y-3">
              <h3 className="font-semibold uppercase tracking-wider text-slate-500">Stay Details</h3>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="form-label">Check-in Date</label>
                  <input type="date" value={checkInDate} onChange={(e) => setCheckInDate(e.target.value)} className="form-input" />
                </div>
                <div>
                  <label className="form-label">Check-out Date</label>
                  <input type="date" value={checkOutDate} onChange={(e) => setCheckOutDate(e.target.value)} className="form-input" />
                </div>
                <div>
                  <label className="form-label">Total Stay</label>
                  <input value={totalStay} onChange={(e) => setTotalStay(e.target.value)} placeholder="2 Nights" className="form-input" />
                </div>
                <div>
                  <label className="form-label">Room No.</label>
                  <input value={roomNo} onChange={(e) => setRoomNo(e.target.value)} placeholder="204" className="form-input" />
                </div>
                <div>
                  <label className="form-label">Room Type</label>
                  <input value={roomType} onChange={(e) => setRoomType(e.target.value)} placeholder="Deluxe Room" className="form-input" />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="form-label">Guests</label>
                    <input value={numGuests} onChange={(e) => setNumGuests(e.target.value)} className="form-input" />
                  </div>
                  <div>
                    <label className="form-label">Ref</label>
                    <input value={bookingRef} onChange={(e) => setBookingRef(e.target.value)} className="form-input" />
                  </div>
                </div>
              </div>
            </section>
          </div>

          {/* 3. Line Items */}
          <section className="rounded-xl border border-slate-200 overflow-hidden">
            <div className="px-4 py-2.5 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
              <h3 className="font-semibold uppercase tracking-wider text-slate-600">
                Line Items (Add, Edit or Remove Rows)
              </h3>
              <button
                type="button"
                onClick={() =>
                  setLineItems((prev) => [
                    ...prev,
                    { description: "", quantity: 1, unitRate: 0, gstRatePercent: 5, amount: 0 },
                  ])
                }
                className="text-navy-700 font-semibold hover:underline flex items-center gap-1"
              >
                <Plus size={13} /> Add Line Item
              </button>
            </div>
            <div className="p-3 space-y-2">
              <div className="grid grid-cols-12 gap-2 font-semibold text-slate-500 px-1">
                <div className="col-span-5">Description</div>
                <div className="col-span-2">Qty</div>
                <div className="col-span-2">Rate (₹)</div>
                <div className="col-span-1">GST %</div>
                <div className="col-span-2">Amount (₹)</div>
              </div>

              {lineItems.map((line, idx) => (
                <div key={idx} className="grid grid-cols-12 gap-2 items-center">
                  <input
                    required
                    value={line.description}
                    onChange={(e) => updateLine(idx, { description: e.target.value })}
                    placeholder="Room Tariff / Extra Bed / Food…"
                    className="col-span-5 form-input"
                  />
                  <input
                    type="number"
                    step="0.01"
                    min={0}
                    value={line.quantity}
                    onChange={(e) => updateLine(idx, { quantity: Number(e.target.value) })}
                    className="col-span-2 form-input tabular-nums"
                  />
                  <input
                    type="number"
                    step="0.01"
                    min={0}
                    value={line.unitRate}
                    onChange={(e) => updateLine(idx, { unitRate: Number(e.target.value) })}
                    className="col-span-2 form-input tabular-nums"
                  />
                  <input
                    type="number"
                    step="0.5"
                    min={0}
                    max={28}
                    value={line.gstRatePercent}
                    onChange={(e) => updateLine(idx, { gstRatePercent: Number(e.target.value) })}
                    className="col-span-1 form-input tabular-nums"
                  />
                  <div className="col-span-2 flex items-center gap-1.5">
                    <input
                      type="number"
                      step="0.01"
                      value={line.amount}
                      onChange={(e) => updateLine(idx, { amount: Number(e.target.value) })}
                      className="form-input tabular-nums font-semibold"
                    />
                    <button
                      type="button"
                      disabled={lineItems.length === 1}
                      onClick={() => setLineItems((prev) => prev.filter((_, i) => i !== idx))}
                      className="p-1.5 text-rose-500 hover:bg-rose-50 rounded-lg disabled:opacity-30"
                      title="Remove line item"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* 4. Tax & Grand Total Overrides */}
          <section className="rounded-xl border border-slate-200 p-4 space-y-3 bg-slate-50/50">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-semibold uppercase tracking-wider text-slate-600">
                GST &amp; Grand Total (Auto or Manual Adjustment)
              </h3>
              <div className="flex items-center gap-4">
                <label className="flex items-center gap-1.5 cursor-pointer text-slate-700">
                  <input
                    type="checkbox"
                    checked={isInterState}
                    onChange={(e) => setIsInterState(e.target.checked)}
                  />
                  Inter-State (IGST)
                </label>
                <label className="flex items-center gap-1.5 cursor-pointer font-medium text-navy-700">
                  <input
                    type="checkbox"
                    checked={autoCalc}
                    onChange={(e) => setAutoCalc(e.target.checked)}
                  />
                  Auto-calculate from rows
                </label>
                <button
                  type="button"
                  onClick={() => recalculate(lineItems, isInterState)}
                  className="btn-secondary py-1 px-2.5 text-[11px]"
                >
                  <Calculator size={12} /> Recalculate Now
                </button>
              </div>
            </div>

            <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
              <div>
                <label className="form-label">Taxable Value (₹)</label>
                <input
                  type="number"
                  step="0.01"
                  value={taxableAmount}
                  onChange={(e) => {
                    setAutoCalc(false);
                    setTaxableAmount(Number(e.target.value));
                  }}
                  className="form-input tabular-nums font-semibold"
                />
              </div>
              <div>
                <label className="form-label">CGST (₹)</label>
                <input
                  type="number"
                  step="0.01"
                  value={cgstAmount}
                  onChange={(e) => {
                    setAutoCalc(false);
                    setCgstAmount(Number(e.target.value));
                  }}
                  className="form-input tabular-nums"
                />
              </div>
              <div>
                <label className="form-label">SGST (₹)</label>
                <input
                  type="number"
                  step="0.01"
                  value={sgstAmount}
                  onChange={(e) => {
                    setAutoCalc(false);
                    setSgstAmount(Number(e.target.value));
                  }}
                  className="form-input tabular-nums"
                />
              </div>
              <div>
                <label className="form-label">IGST (₹)</label>
                <input
                  type="number"
                  step="0.01"
                  value={igstAmount}
                  onChange={(e) => {
                    setAutoCalc(false);
                    setIgstAmount(Number(e.target.value));
                  }}
                  className="form-input tabular-nums"
                />
              </div>
              <div>
                <label className="form-label">Grand Total (₹)</label>
                <input
                  type="number"
                  step="0.01"
                  value={grandTotal}
                  onChange={(e) => {
                    const val = Number(e.target.value);
                    setAutoCalc(false);
                    setGrandTotal(val);
                    setWords(amountInWords(val));
                  }}
                  className="form-input tabular-nums font-bold text-navy-800 border-navy-300"
                />
              </div>
            </div>

            <div>
              <label className="form-label">Amount in Words</label>
              <input value={words} onChange={(e) => setWords(e.target.value)} className="form-input" />
            </div>
          </section>

          {/* 5. Payment Details Box */}
          <section className="rounded-xl border border-slate-200 p-4 space-y-3">
            <h3 className="font-semibold uppercase tracking-wider text-slate-500">Payment Details (Printed on Invoice)</h3>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              <div>
                <label className="form-label">Mode of Payment</label>
                <input value={payMode} onChange={(e) => setPayMode(e.target.value)} placeholder="Cash / UPI / Card" className="form-input" />
              </div>
              <div>
                <label className="form-label">Transaction ID</label>
                <input value={payTxn} onChange={(e) => setPayTxn(e.target.value)} className="form-input font-mono" />
              </div>
              <div>
                <label className="form-label">Payment Date</label>
                <input value={payDate} onChange={(e) => setPayDate(e.target.value)} placeholder="DD.MM.YYYY" className="form-input" />
              </div>
              <div>
                <label className="form-label">Bank Details</label>
                <input value={payBank} onChange={(e) => setPayBank(e.target.value)} className="form-input" />
              </div>
            </div>
          </section>
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-slate-200 bg-slate-50 rounded-b-2xl flex items-center justify-end gap-2">
          <button type="button" onClick={onClose} className="btn-secondary text-xs">
            Cancel
          </button>
          <button type="submit" disabled={saving} className="btn-primary text-xs">
            {saving && <Loader2 size={14} className="animate-spin" />}
            {isEdit ? "Save Invoice Changes" : "Create Invoice"}
          </button>
        </div>
      </form>
    </div>
  );
}
