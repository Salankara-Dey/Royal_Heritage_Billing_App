// Client-side Tax Invoice PDF generator (jsPDF) + instant print helper matching The Royal Heritage template

function formatShortDate(dateInput?: string | Date | null): string {
  if (!dateInput) return "";
  const d = new Date(dateInput);
  if (Number.isNaN(d.getTime())) return String(dateInput);
  const dd = String(d.getDate()).padStart(2, "0");
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const yy = String(d.getFullYear()).slice(-2);
  return `${dd}.${mm}.${yy}`;
}

function formatFullDate(dateInput?: string | Date | null): string {
  if (!dateInput) return "";
  const d = new Date(dateInput);
  if (Number.isNaN(d.getTime())) return String(dateInput);
  const dd = String(d.getDate()).padStart(2, "0");
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const yyyy = d.getFullYear();
  return `${dd}.${mm}.${yyyy}`;
}

function formatAmountText(n: number): string {
  const num = Number(n) || 0;
  const isWhole = Math.abs(num - Math.round(num)) < 0.001;
  return `Rs. ${num.toLocaleString("en-IN", {
    minimumFractionDigits: isWhole ? 0 : 2,
    maximumFractionDigits: 2,
  })}`;
}

function parseJsonSafe<T>(raw?: string | null): Partial<T> {
  if (!raw) return {};
  try {
    return JSON.parse(raw) as Partial<T>;
  } catch {
    return {};
  }
}

export async function downloadInvoicePdf(invoice: any): Promise<string> {
  const { jsPDF } = await import("jspdf");
  const doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });

  const NAVY: [number, number, number] = [18, 35, 91];
  const GOLD: [number, number, number] = [201, 154, 46];
  const MUTED_LINE: [number, number, number] = [154, 165, 196];
  const margin = 12;
  const pageW = 210;
  const contentW = pageW - margin * 2; // 186mm

  const r = invoice.reservation;
  const stayOverride = parseJsonSafe<{
    checkInDate?: string;
    checkOutDate?: string;
    totalStay?: string;
    roomNo?: string;
    roomType?: string;
    numGuests?: string;
    bookingRef?: string;
  }>(invoice.stayDetailsJson);

  const payOverride = parseJsonSafe<{
    mode?: string;
    transactionId?: string;
    paymentDate?: string;
    bankDetails?: string;
  }>(invoice.paymentDetailsJson);

  const lastPayment = invoice.payments?.[0];
  const hasIgst = Number(invoice.igstAmount) > 0;
  const taxable = Number(invoice.taxableAmount) || 0;
  const cgstAmt = Number(invoice.cgstAmount) || 0;
  const sgstAmt = Number(invoice.sgstAmount) || 0;
  const igstAmt = Number(invoice.igstAmount) || 0;
  const totalGst = Number(invoice.totalGst) || 0;
  const grandTotal = Number(invoice.grandTotal) || 0;

  const halfRate =
    taxable > 0
      ? Math.round((cgstAmt / taxable) * 10000) / 100
      : Number(invoice.lineItems?.[0]?.gstRatePercent ?? 5) / 2;
  const fullRate =
    taxable > 0
      ? Math.round((totalGst / taxable) * 10000) / 100
      : Number(invoice.lineItems?.[0]?.gstRatePercent ?? 5);

  const checkInVal = stayOverride.checkInDate
    ? formatShortDate(stayOverride.checkInDate)
    : r?.checkInDate
    ? formatShortDate(r.checkInDate)
    : "";
  const checkOutVal = stayOverride.checkOutDate
    ? formatShortDate(stayOverride.checkOutDate)
    : r?.checkOutDate
    ? formatShortDate(r.checkOutDate)
    : "";
  const totalStayVal =
    stayOverride.totalStay ??
    (r?.totalNights ? `${r.totalNights} Night${r.totalNights > 1 ? "s" : ""}` : "");
  const roomNoVal = stayOverride.roomNo ?? r?.room?.number ?? "";
  const roomTypeVal = stayOverride.roomType ?? r?.room?.roomType?.name ?? "";
  const numGuestsVal =
    stayOverride.numGuests ?? (r?.numGuests !== undefined ? String(r.numGuests) : "");
  const bookingRefVal = stayOverride.bookingRef ?? r?.bookingRef ?? "";

  const payModeVal =
    payOverride.mode ?? (lastPayment ? lastPayment.mode.replace(/_/g, " ") : "");
  const payTxnVal = payOverride.transactionId ?? lastPayment?.transactionId ?? "";
  const payDateVal =
    payOverride.paymentDate ??
    (lastPayment?.paidAt ? formatFullDate(lastPayment.paidAt) : "");
  const payBankVal = payOverride.bankDetails ?? lastPayment?.bankReference ?? "";

  // Subtle corner flourishes
  doc.setDrawColor(...GOLD);
  doc.setLineWidth(0.7);
  doc.line(5, 5, 13, 5);
  doc.line(5, 5, 5, 13);
  doc.line(pageW - 5, 5, pageW - 13, 5);
  doc.line(pageW - 5, 5, pageW - 5, 13);
  doc.line(5, 292, 13, 292);
  doc.line(5, 292, 5, 284);
  doc.line(pageW - 5, 292, pageW - 13, 292);
  doc.line(pageW - 5, 292, pageW - 5, 284);

  // Header centered title + right Tax Invoice
  doc.setFont("times", "bold");
  doc.setTextColor(...NAVY);
  doc.setFontSize(19);
  doc.text("THE ROYAL HERITAGE", pageW / 2, 22, { align: "center" });

  doc.setFont("times", "bold");
  doc.setTextColor(...GOLD);
  doc.setFontSize(8.5);
  doc.text("LUXURY STAYS, ROYAL EXPERIENCES", pageW / 2, 27, { align: "center" });

  doc.setTextColor(...NAVY);
  doc.setFontSize(12);
  doc.text("TAX INVOICE", pageW - margin, 22, { align: "right" });
  doc.setFont("times", "normal");
  doc.setFontSize(7.5);
  doc.text("(ORIGINAL FOR RECIPIENT)", pageW - margin, 26.5, { align: "right" });

  doc.setDrawColor(...GOLD);
  doc.setLineWidth(0.5);
  doc.line(margin, 32, pageW - margin, 32);

  // Hotel Address & Invoice Meta Table
  let y = 38;
  doc.setFont("times", "normal");
  doc.setFontSize(8.8);
  doc.setTextColor(...NAVY);
  const addrLines = [
    "Plot No. 516/1749/3/10/3486,",
    "Near Royal Enfield Showroom,",
    "KIIT Road, Patia,",
    "Bhubaneswar - 751024, Odisha, India",
    "GSTIN: 21GREPP9662L1Z6",
    "Phone: +91 78540 23335",
    "Email: stayroyalheritage@gmail.com",
  ];
  addrLines.forEach((line, idx) => {
    doc.text(line, margin, y + idx * 4.4);
  });

  const metaX = margin + 96;
  const metaW1 = 38;
  const metaW2 = contentW - 96 - metaW1;
  const metaRows = [
    ["Invoice No.", String(invoice.invoiceNumber ?? "")],
    ["Invoice Date", formatFullDate(invoice.invoiceDate)],
    ["Place of Supply", String(invoice.placeOfSupply || "Odisha")],
    ["Reverse Charge", invoice.reverseCharge ? "Yes" : "N.A."],
    ["Invoice Type", String(invoice.invoiceType || "Accommodation Invoice")],
  ];

  doc.setLineWidth(0.3);
  metaRows.forEach(([k, v], i) => {
    const ry = 35.5 + i * 6.4;
    doc.setFillColor(...NAVY);
    doc.setDrawColor(...NAVY);
    doc.rect(metaX, ry, metaW1, 6.4, "FD");
    doc.setFont("times", "bold");
    doc.setFontSize(8.5);
    doc.setTextColor(255, 255, 255);
    doc.text(k, metaX + 2.5, ry + 4.4);

    doc.setFillColor(255, 255, 255);
    doc.rect(metaX + metaW1, ry, metaW2, 6.4, "D");
    doc.setFont("times", "normal");
    doc.setTextColor(...NAVY);
    doc.text(v, metaX + metaW1 + metaW2 / 2, ry + 4.4, { align: "center" });
  });

  // Bill To + Stay Details Box
  y = 73;
  const leftW = Math.round(contentW * 0.48);
  const rightW = contentW - leftW;
  const boxH = 42;

  doc.setFillColor(...NAVY);
  doc.rect(margin, y, leftW, 6.8, "FD");
  doc.rect(margin + leftW, y, rightW, 6.8, "FD");
  doc.setFont("times", "bold");
  doc.setFontSize(8.5);
  doc.setTextColor(255, 255, 255);
  doc.text("BILL TO (GUEST DETAILS)", margin + leftW / 2, y + 4.7, { align: "center" });
  doc.text("STAY DETAILS", margin + leftW + rightW / 2, y + 4.7, { align: "center" });
  doc.setDrawColor(255, 255, 255);
  doc.line(margin + leftW, y, margin + leftW, y + 6.8);

  doc.setDrawColor(...NAVY);
  doc.rect(margin, y + 6.8, leftW, boxH, "D");
  doc.rect(margin + leftW, y + 6.8, rightW, boxH, "D");

  doc.setTextColor(...NAVY);
  doc.setFontSize(8.5);
  const billRows = [
    ["Guest Name", String(invoice.guestName || "")],
    ["Mobile", String(invoice.guestMobile || "")],
    ["Address", String(invoice.guestAddress || "")],
    ...(invoice.guestGstin ? [["GST No.", String(invoice.guestGstin)]] : []),
  ];
  let by = y + 12.5;
  for (const [k, v] of billRows) {
    doc.setFont("times", "bold");
    doc.text(k, margin + 3, by);
    doc.setFont("times", "normal");
    doc.text(":", margin + 24, by);
    const wrapped = doc.splitTextToSize(v, leftW - 30);
    doc.text(wrapped, margin + 27, by);
    by += Math.max(5.2, wrapped.length * 4.5 + 1.2);
  }

  const stayRows = [
    ["Check-in Date", checkInVal],
    ["Check-out Date", checkOutVal],
    ["Total Stay", totalStayVal],
    ["Room No.", roomNoVal],
    ["Room Type", roomTypeVal],
    ["No. of Guests", numGuestsVal],
    ["Booking Reference", bookingRefVal],
  ];
  stayRows.forEach(([k, v], i) => {
    const sy = y + 12.2 + i * 5.2;
    doc.setFont("times", "bold");
    doc.text(k, margin + leftW + 3, sy);
    doc.setFont("times", "normal");
    doc.text(":", margin + leftW + 33, sy);
    doc.text(String(v || ""), margin + leftW + 36, sy);
  });

  // Line Items Table
  y = y + 6.8 + boxH + 5;
  const colW = [17, 79, 30, 30, 30];
  const headers = ["SL. NO.", "DESCRIPTION", "QTY", "RATE (Rs.)", "AMOUNT (Rs.)"];
  doc.setFillColor(...NAVY);
  doc.rect(margin, y, contentW, 7, "FD");
  doc.setFont("times", "bold");
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(8.2);
  let cx = margin;
  headers.forEach((h, i) => {
    doc.text(h, cx + colW[i]! / 2, y + 4.8, { align: "center" });
    if (i < headers.length - 1) {
      doc.setDrawColor(255, 255, 255);
      doc.line(cx + colW[i]!, y, cx + colW[i]!, y + 7);
    }
    cx += colW[i]!;
  });

  y += 7;
  const items = invoice.lineItems ?? [];
  doc.setTextColor(...NAVY);
  doc.setFont("times", "normal");
  doc.setFontSize(8.8);
  items.forEach((line: any) => {
    const rowH = 7.5;
    cx = margin;
    doc.setDrawColor(...NAVY);
    doc.line(margin, y, margin, y + rowH);
    colW.forEach((w) => {
      doc.line(cx + w, y, cx + w, y + rowH);
      cx += w;
    });
    doc.setDrawColor(...MUTED_LINE);
    doc.line(margin, y + rowH, pageW - margin, y + rowH);

    const isRoom =
      String(line.description).toLowerCase().includes("room") ||
      String(line.description).toLowerCase().includes("tariff");
    const qtyStr = isRoom
      ? `${Number(line.quantity)} Night${Number(line.quantity) > 1 ? "s" : ""}`
      : String(Number(line.quantity));

    doc.text(String(line.slNo), margin + colW[0]! / 2, y + 5, { align: "center" });
    doc.text(String(line.description), margin + colW[0]! + 2.5, y + 5);
    doc.text(qtyStr, margin + colW[0]! + colW[1]! + colW[2]! / 2, y + 5, { align: "center" });
    doc.text(
      formatAmountText(Number(line.unitRate)),
      margin + colW[0]! + colW[1]! + colW[2]! + colW[3]! / 2,
      y + 5,
      { align: "center" }
    );
    doc.text(
      formatAmountText(Number(line.amount)),
      margin + colW[0]! + colW[1]! + colW[2]! + colW[3]! + colW[4]! / 2,
      y + 5,
      { align: "center" }
    );
    y += rowH;
  });

  // Blank spacer row matching template
  doc.setDrawColor(...NAVY);
  cx = margin;
  doc.line(margin, y, margin, y + 6);
  colW.forEach((w) => {
    doc.line(cx + w, y, cx + w, y + 6);
    cx += w;
  });
  y += 6;

  // Subtotal row
  doc.rect(margin, y, contentW - colW[4]!, 7, "D");
  doc.rect(margin + contentW - colW[4]!, y, colW[4]!, 7, "D");
  doc.setFont("times", "bold");
  doc.text("SUBTOTAL (TAXABLE VALUE)", margin + 3, y + 4.8);
  doc.text(
    formatAmountText(taxable),
    margin + contentW - colW[4]! / 2,
    y + 4.8,
    { align: "center" }
  );

  // GST Breakup Table
  y += 11;
  doc.rect(margin, y, contentW, 6.2, "D");
  doc.setFontSize(8.5);
  doc.text("GST BREAKUP", pageW / 2, y + 4.4, { align: "center" });
  y += 6.2;

  const qW = contentW / 4;
  if (hasIgst) {
    doc.rect(margin, y, qW, 6.5, "D");
    doc.rect(margin + qW, y, qW * 2, 6.5, "D");
    doc.rect(margin + qW * 3, y, qW, 6.5, "D");
    doc.text("TAXABLE VALUE (Rs.)", margin + qW * 0.5, y + 4.5, { align: "center" });
    doc.text(`IGST @ ${fullRate}% (Rs.)`, margin + qW * 2, y + 4.5, { align: "center" });
    doc.text("TOTAL GST (Rs.)", margin + qW * 3.5, y + 4.5, { align: "center" });
    y += 6.5;

    doc.rect(margin, y, qW, 7, "D");
    doc.rect(margin + qW, y, qW * 2, 7, "D");
    doc.rect(margin + qW * 3, y, qW, 7, "D");
    doc.text(formatAmountText(taxable), margin + qW * 0.5, y + 4.8, { align: "center" });
    doc.text(formatAmountText(igstAmt), margin + qW * 2, y + 4.8, { align: "center" });
    doc.text(formatAmountText(totalGst), margin + qW * 3.5, y + 4.8, { align: "center" });
  } else {
    for (let i = 0; i < 4; i++) doc.rect(margin + qW * i, y, qW, 6.5, "D");
    doc.text("TAXABLE VALUE (Rs.)", margin + qW * 0.5, y + 4.5, { align: "center" });
    doc.text(`CGST @ ${halfRate}% (Rs.)`, margin + qW * 1.5, y + 4.5, { align: "center" });
    doc.text(`SGST @ ${halfRate}% (Rs.)`, margin + qW * 2.5, y + 4.5, { align: "center" });
    doc.text("TOTAL GST (Rs.)", margin + qW * 3.5, y + 4.5, { align: "center" });
    y += 6.5;

    for (let i = 0; i < 4; i++) doc.rect(margin + qW * i, y, qW, 7, "D");
    doc.text(formatAmountText(taxable), margin + qW * 0.5, y + 4.8, { align: "center" });
    doc.text(formatAmountText(cgstAmt), margin + qW * 1.5, y + 4.8, { align: "center" });
    doc.text(formatAmountText(sgstAmt), margin + qW * 2.5, y + 4.8, { align: "center" });
    doc.text(formatAmountText(totalGst), margin + qW * 3.5, y + 4.8, { align: "center" });
  }

  // Grand Total + Amount in Words
  y += 11;
  const gtW = Math.round(contentW * 0.44);
  doc.setFillColor(...NAVY);
  doc.rect(margin, y, gtW, 9.5, "FD");
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(12);
  doc.text("GRAND TOTAL", margin + gtW / 2, y + 6.4, { align: "center" });

  doc.rect(margin + gtW, y, contentW - gtW, 9.5, "D");
  doc.setTextColor(...NAVY);
  doc.setFontSize(13);
  doc.text(formatAmountText(grandTotal), margin + gtW + (contentW - gtW) / 2, y + 6.5, {
    align: "center",
  });
  y += 9.5;

  doc.rect(margin, y, contentW, 11.5, "D");
  doc.setFont("times", "normal");
  doc.setFontSize(7.5);
  doc.text("Amount in Words:", margin + 3, y + 4);
  doc.setFont("times", "bold");
  doc.setFontSize(10);
  doc.text(String(invoice.amountInWords || ""), pageW / 2, y + 9, { align: "center" });

  // Bottom 3 blocks: Payment Details, Terms, Signatory
  y += 16.5;
  const pW = Math.round(contentW * 0.29);
  const tW = Math.round(contentW * 0.42);
  const gap = 5;
  const sW = contentW - pW - tW - gap * 2;
  const bH = 29;

  doc.setFillColor(...NAVY);
  doc.rect(margin, y, pW, 6.2, "FD");
  doc.rect(margin + pW + gap, y, tW, 6.2, "FD");
  doc.setFontSize(8);
  doc.setTextColor(255, 255, 255);
  doc.text("PAYMENT DETAILS", margin + pW / 2, y + 4.4, { align: "center" });
  doc.text("TERMS & CONDITIONS", margin + pW + gap + tW / 2, y + 4.4, { align: "center" });

  doc.setTextColor(...NAVY);
  doc.rect(margin, y + 6.2, pW, bH, "D");
  doc.rect(margin + pW + gap, y + 6.2, tW, bH, "D");

  const payLines = [
    ["Mode of Payment", payModeVal],
    ["Transaction ID", payTxnVal],
    ["Payment Date", payDateVal],
    ["Bank Details", payBankVal],
  ];
  doc.setFont("times", "normal");
  doc.setFontSize(7.5);
  payLines.forEach(([k, v], i) => {
    const py = y + 11.5 + i * 5.6;
    doc.text(k, margin + 2.5, py);
    doc.text(`: ${v || ""}`, margin + 28, py);
  });

  const terms = [
    "1. Check-out time is 11:00 AM.",
    "2. Any damages to hotel property will be charged extra.",
    "3. This is a computer generated invoice and does not require a physical signature.",
    "4. Goods once sold / services rendered cannot be taken back.",
  ];
  let ty = y + 10.8;
  for (const t of terms) {
    const linesWrap = doc.splitTextToSize(t, tW - 5);
    doc.text(linesWrap, margin + pW + gap + 2.5, ty);
    ty += linesWrap.length * 3.6 + 1.2;
  }

  const sigX = margin + pW + gap + tW + gap;
  doc.setFontSize(9);
  doc.text("For The Royal Heritage", sigX + sW / 2, y + 8, { align: "center" });
  doc.line(sigX + 3, y + bH + 1, sigX + sW - 3, y + bH + 1);
  doc.setFontSize(8.2);
  doc.text("Authorized Signatory", sigX + sW / 2, y + bH + 5.5, { align: "center" });

  // Footer
  const fy = Math.min(278, y + bH + 18);
  doc.setDrawColor(...GOLD);
  doc.line(margin, fy, margin + 45, fy);
  doc.line(pageW - margin - 45, fy, pageW - margin, fy);
  doc.setFont("times", "italic");
  doc.setFontSize(9);
  doc.setTextColor(...NAVY);
  doc.text("Thank you for staying at The Royal Heritage.", pageW / 2, fy - 1, { align: "center" });
  doc.text("We look forward to welcoming you again.", pageW / 2, fy + 4, { align: "center" });

  const safeInvNo = String(invoice.invoiceNumber || "Invoice").replace(/[^a-zA-Z0-9_-]+/g, "-");
  const fileName = `Royal_Heritage_${safeInvNo}.pdf`;
  doc.save(fileName);
  return fileName;
}

export function printInvoiceElementById(
  elementId: string,
  invoiceNumber?: string
): boolean {
  if (typeof window === "undefined") return false;
  const el = document.getElementById(elementId);
  if (!el) return false;

  const win = window.open("", "_blank", "width=920,height=920");
  if (!win) return false;

  win.document.write(`
    <html>
      <head>
        <title>Tax Invoice - ${invoiceNumber || "The Royal Heritage"}</title>
        <style>
          body { margin: 0; padding: 12px; background: #fff; }
          @media print { body { padding: 0; } }
        </style>
      </head>
      <body>${el.outerHTML}</body>
    </html>
  `);
  win.document.close();
  win.focus();
  setTimeout(() => {
    try {
      win.print();
    } catch {
      // ignore closed window errors
    }
  }, 350);
  return true;
}
