// Invoice PDF / Printable Template – Exact match to The Royal Heritage Tax Invoice
import React from "react";

interface Props {
  invoice: any;
}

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

function formatMoney(n: number): string {
  const num = Number(n) || 0;
  const isWhole = Math.abs(num - Math.round(num)) < 0.001;
  return num.toLocaleString("en-IN", {
    minimumFractionDigits: isWhole ? 0 : 2,
    maximumFractionDigits: 2,
  });
}

function parseJsonSafe<T>(raw?: string | null): Partial<T> {
  if (!raw) return {};
  try {
    return JSON.parse(raw) as Partial<T>;
  } catch {
    return {};
  }
}

export default function InvoicePDF({ invoice }: Props) {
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

  const halfRate =
    taxable > 0
      ? Math.round(((cgstAmt / taxable) * 100) * 100) / 100
      : Number(invoice.lineItems?.[0]?.gstRatePercent ?? 5) / 2;
  const fullRate =
    taxable > 0
      ? Math.round(((totalGst / taxable) * 100) * 100) / 100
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

  const NAVY = "#12235B";
  const GOLD = "#C99A2E";

  return (
    <div
      id="printable-invoice"
      style={{
        fontFamily: "Georgia, 'Times New Roman', serif",
        color: NAVY,
        width: "100%",
        maxWidth: "210mm",
        margin: "0 auto",
        padding: "10mm 12mm",
        fontSize: "9.5pt",
        background: "#fff",
        position: "relative",
        boxSizing: "border-box",
      }}
    >
      {/* Subtle Corner Gold Accents */}
      <div style={{ position: "absolute", top: "6px", left: "6px", width: "22px", height: "22px", borderTop: `2px solid ${GOLD}`, borderLeft: `2px solid ${GOLD}` }} />
      <div style={{ position: "absolute", top: "6px", right: "6px", width: "22px", height: "22px", borderTop: `2px solid ${GOLD}`, borderRight: `2px solid ${GOLD}` }} />
      <div style={{ position: "absolute", bottom: "6px", left: "6px", width: "22px", height: "22px", borderBottom: `2px solid ${GOLD}`, borderLeft: `2px solid ${GOLD}` }} />
      <div style={{ position: "absolute", bottom: "6px", right: "6px", width: "22px", height: "22px", borderBottom: `2px solid ${GOLD}`, borderRight: `2px solid ${GOLD}` }} />

      {/* ── HEADER ── */}
      <div
        style={{
          display: "flex",
          alignItems: "flex-start",
          justifyContent: "space-between",
          paddingBottom: "8px",
          marginBottom: "10px",
          borderBottom: `1.5px solid ${GOLD}`,
        }}
      >
        <div style={{ width: "145px" }} />

        <div style={{ textAlign: "center", flex: 1 }}>
          {/* Gold Lotus Crest SVG */}
          <div style={{ display: "flex", justifyContent: "center", marginBottom: "4px" }}>
            <svg width="58" height="40" viewBox="0 0 100 70" fill="none">
              <path d="M50 6C42 18 39 28 50 42C61 28 58 18 50 6Z" stroke={GOLD} strokeWidth="3.2" fill="#FDF7E7" />
              <path d="M50 48C34 40 24 28 24 14C36 20 44 30 50 48Z" stroke={GOLD} strokeWidth="3.2" fill="#FDF7E7" />
              <path d="M50 48C66 40 76 28 76 14C64 20 56 30 50 48Z" stroke={GOLD} strokeWidth="3.2" fill="#FDF7E7" />
              <path d="M50 52C30 49 16 40 10 27C23 28 36 37 50 52Z" stroke={GOLD} strokeWidth="3" fill="#FDF7E7" />
              <path d="M50 52C70 49 84 40 90 27C77 28 64 37 50 52Z" stroke={GOLD} strokeWidth="3" fill="#FDF7E7" />
              <path d="M26 58C36 55 43 56 50 64C57 56 64 55 74 58" stroke={GOLD} strokeWidth="2.8" strokeLinecap="round" />
            </svg>
          </div>
          <div style={{ fontSize: "19pt", fontWeight: "bold", letterSpacing: "1.5px", color: NAVY, lineHeight: 1.1 }}>
            THE ROYAL HERITAGE
          </div>
          <div style={{ color: GOLD, fontSize: "8.5pt", letterSpacing: "1.8px", marginTop: "3px", fontWeight: 600 }}>
            LUXURY STAYS, ROYAL EXPERIENCES
          </div>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: "6px", marginTop: "4px" }}>
            <span style={{ height: "1px", width: "42px", background: GOLD, display: "inline-block" }} />
            <span style={{ color: GOLD, fontSize: "8pt" }}>❖</span>
            <span style={{ height: "1px", width: "42px", background: GOLD, display: "inline-block" }} />
          </div>
        </div>

        <div style={{ width: "145px", textAlign: "right", paddingTop: "24px" }}>
          <div style={{ fontSize: "13pt", fontWeight: "bold", color: NAVY, letterSpacing: "0.5px" }}>
            TAX INVOICE
          </div>
          <div style={{ fontSize: "7.5pt", color: NAVY, marginTop: "2px" }}>
            (ORIGINAL FOR RECIPIENT)
          </div>
        </div>
      </div>

      {/* ── HOTEL ADDRESS + INVOICE META TABLE ── */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: "16px", marginBottom: "12px" }}>
        <div style={{ fontSize: "8.5pt", lineHeight: "1.55", flex: 1 }}>
          <div style={{ display: "flex", gap: "8px", alignItems: "flex-start" }}>
            <span style={{ fontWeight: "bold", width: "14px" }}>📍</span>
            <div>
              <div>Plot No. 516/1749/3/10/3486,</div>
              <div>Near Royal Enfield Showroom,</div>
              <div>KIIT Road, Patia,</div>
              <div>Bhubaneswar – 751024, Odisha, India</div>
              <div>GSTIN: 21GREPP9662L1Z6</div>
            </div>
          </div>
          <div style={{ display: "flex", gap: "8px", marginTop: "4px" }}>
            <span style={{ width: "14px" }}>📞</span>
            <span>+91 78540 23335</span>
          </div>
          <div style={{ display: "flex", gap: "8px", marginTop: "2px" }}>
            <span style={{ width: "14px" }}>✉</span>
            <span>stayroyalheritage@gmail.com</span>
          </div>
        </div>

        <table style={{ borderCollapse: "collapse", fontSize: "8.5pt", width: "48%" }}>
          <tbody>
            {[
              ["Invoice No.",     invoice.invoiceNumber],
              ["Invoice Date",    formatFullDate(invoice.invoiceDate)],
              ["Place of Supply", invoice.placeOfSupply || "Odisha"],
              ["Reverse Charge",  invoice.reverseCharge ? "Yes" : "N.A."],
              ["Invoice Type",    invoice.invoiceType || "Accommodation Invoice"],
            ].map(([k, v]) => (
              <tr key={k}>
                <td
                  style={{
                    border: `1px solid ${NAVY}`,
                    padding: "4px 8px",
                    fontWeight: "bold",
                    background: NAVY,
                    color: "#fff",
                    width: "42%",
                  }}
                >
                  {k}
                </td>
                <td
                  style={{
                    border: `1px solid ${NAVY}`,
                    padding: "4px 8px",
                    textAlign: "center",
                    color: NAVY,
                  }}
                >
                  {v}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* ── BILL TO + STAY DETAILS ── */}
      <table style={{ borderCollapse: "collapse", width: "100%", fontSize: "8.5pt", marginBottom: "12px", border: `1px solid ${NAVY}` }}>
        <thead>
          <tr>
            <th
              style={{
                background: NAVY,
                color: "#fff",
                padding: "5px 8px",
                textAlign: "center",
                width: "48%",
                borderRight: "1px solid #fff",
                fontWeight: "bold",
              }}
            >
              BILL TO (GUEST DETAILS)
            </th>
            <th
              style={{
                background: NAVY,
                color: "#fff",
                padding: "5px 8px",
                textAlign: "center",
                width: "52%",
                fontWeight: "bold",
              }}
            >
              STAY DETAILS
            </th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td style={{ verticalAlign: "top", padding: "8px 10px", borderRight: `1px solid ${NAVY}` }}>
              <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "8.5pt" }}>
                <tbody>
                  <tr>
                    <td style={{ padding: "2.5px 0", fontWeight: "bold", width: "86px", verticalAlign: "top" }}>Guest Name</td>
                    <td style={{ padding: "2.5px 4px", width: "10px", verticalAlign: "top" }}>:</td>
                    <td style={{ padding: "2.5px 0", verticalAlign: "top" }}>{invoice.guestName}</td>
                  </tr>
                  <tr>
                    <td style={{ padding: "2.5px 0", fontWeight: "bold", verticalAlign: "top" }}>Mobile</td>
                    <td style={{ padding: "2.5px 4px", verticalAlign: "top" }}>:</td>
                    <td style={{ padding: "2.5px 0", verticalAlign: "top" }}>{invoice.guestMobile}</td>
                  </tr>
                  <tr>
                    <td style={{ padding: "2.5px 0", fontWeight: "bold", verticalAlign: "top" }}>Address</td>
                    <td style={{ padding: "2.5px 4px", verticalAlign: "top" }}>:</td>
                    <td style={{ padding: "2.5px 0", verticalAlign: "top" }}>{invoice.guestAddress || ""}</td>
                  </tr>
                  {invoice.guestGstin && (
                    <tr>
                      <td style={{ padding: "2.5px 0", fontWeight: "bold", verticalAlign: "top" }}>GST No.</td>
                      <td style={{ padding: "2.5px 4px", verticalAlign: "top" }}>:</td>
                      <td style={{ padding: "2.5px 0", verticalAlign: "top" }}>{invoice.guestGstin}</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </td>

            <td style={{ verticalAlign: "top", padding: "8px 10px" }}>
              <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "8.5pt" }}>
                <tbody>
                  {[
                    ["Check-in Date",     checkInVal],
                    ["Check-out Date",    checkOutVal],
                    ["Total Stay",        totalStayVal],
                    ["Room No.",          roomNoVal],
                    ["Room Type",         roomTypeVal],
                    ["No. of Guests",     numGuestsVal],
                    ["Booking Reference", bookingRefVal],
                  ].map(([k, v]) => (
                    <tr key={k}>
                      <td style={{ padding: "2px 0", fontWeight: "bold", width: "120px" }}>{k}</td>
                      <td style={{ padding: "2px 4px", width: "10px" }}>:</td>
                      <td style={{ padding: "2px 0" }}>{v}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </td>
          </tr>
        </tbody>
      </table>

      {/* ── LINE ITEMS TABLE ── */}
      <table style={{ borderCollapse: "collapse", width: "100%", fontSize: "8.5pt", marginBottom: "10px", border: `1px solid ${NAVY}` }}>
        <thead>
          <tr style={{ background: NAVY, color: "#fff" }}>
            <th style={{ padding: "5px 6px", textAlign: "center", width: "9%", borderRight: "1px solid #fff" }}>SL. NO.</th>
            <th style={{ padding: "5px 8px", textAlign: "center", width: "43%", borderRight: "1px solid #fff" }}>DESCRIPTION</th>
            <th style={{ padding: "5px 6px", textAlign: "center", width: "16%", borderRight: "1px solid #fff" }}>QTY</th>
            <th style={{ padding: "5px 6px", textAlign: "center", width: "16%", borderRight: "1px solid #fff" }}>RATE (₹)</th>
            <th style={{ padding: "5px 6px", textAlign: "center", width: "16%" }}>AMOUNT (₹)</th>
          </tr>
        </thead>
        <tbody>
          {(invoice.lineItems ?? []).map((line: any) => {
            const isRoomLine = String(line.description).toLowerCase().includes("room") || String(line.description).toLowerCase().includes("tariff");
            const qtyDisplay = isRoomLine
              ? `${Number(line.quantity)} Night${Number(line.quantity) > 1 ? "s" : ""}`
              : String(Number(line.quantity));
            return (
              <tr key={line.id ?? line.slNo}>
                <td style={{ border: `1px solid ${NAVY}`, borderBottom: "1px dotted #9aa5c4", padding: "6px", textAlign: "center" }}>{line.slNo}</td>
                <td style={{ border: `1px solid ${NAVY}`, borderBottom: "1px dotted #9aa5c4", padding: "6px 8px" }}>{line.description}</td>
                <td style={{ border: `1px solid ${NAVY}`, borderBottom: "1px dotted #9aa5c4", padding: "6px", textAlign: "center" }}>{qtyDisplay}</td>
                <td style={{ border: `1px solid ${NAVY}`, borderBottom: "1px dotted #9aa5c4", padding: "6px 8px", textAlign: "center" }}>
                  ₹{formatMoney(Number(line.unitRate))}
                </td>
                <td style={{ border: `1px solid ${NAVY}`, borderBottom: "1px dotted #9aa5c4", padding: "6px 8px", textAlign: "center" }}>
                  ₹{formatMoney(Number(line.amount))}
                </td>
              </tr>
            );
          })}
          {/* Blank ledger row matching paper template */}
          <tr>
            <td style={{ borderLeft: `1px solid ${NAVY}`, borderRight: `1px solid ${NAVY}`, height: "22px" }} />
            <td style={{ borderRight: `1px solid ${NAVY}` }} />
            <td style={{ borderRight: `1px solid ${NAVY}` }} />
            <td style={{ borderRight: `1px solid ${NAVY}` }} />
            <td style={{ borderRight: `1px solid ${NAVY}` }} />
          </tr>
          {/* Subtotal */}
          <tr>
            <td
              colSpan={4}
              style={{
                borderTop: `1px solid ${NAVY}`,
                borderRight: `1px solid ${NAVY}`,
                padding: "5px 10px",
                fontWeight: "bold",
                textAlign: "left",
              }}
            >
              SUBTOTAL (TAXABLE VALUE)
            </td>
            <td
              style={{
                borderTop: `1px solid ${NAVY}`,
                padding: "5px 8px",
                textAlign: "center",
                fontWeight: "bold",
              }}
            >
              ₹{formatMoney(taxable)}
            </td>
          </tr>
        </tbody>
      </table>

      {/* ── GST BREAKUP ── */}
      <table style={{ borderCollapse: "collapse", width: "100%", fontSize: "8.5pt", marginBottom: "10px", border: `1px solid ${NAVY}` }}>
        <thead>
          <tr>
            <th colSpan={4} style={{ padding: "4px 6px", textAlign: "center", borderBottom: `1px solid ${NAVY}`, fontWeight: "bold" }}>
              GST BREAKUP
            </th>
          </tr>
          <tr>
            <th style={{ padding: "4px 6px", textAlign: "center", borderRight: `1px solid ${NAVY}`, borderBottom: `1px solid ${NAVY}`, width: "25%" }}>
              TAXABLE VALUE (₹)
            </th>
            {hasIgst ? (
              <th colSpan={2} style={{ padding: "4px 6px", textAlign: "center", borderRight: `1px solid ${NAVY}`, borderBottom: `1px solid ${NAVY}`, width: "50%" }}>
                IGST @ {fullRate}% (₹)
              </th>
            ) : (
              <>
                <th style={{ padding: "4px 6px", textAlign: "center", borderRight: `1px solid ${NAVY}`, borderBottom: `1px solid ${NAVY}`, width: "25%" }}>
                  CGST @ {halfRate}% (₹)
                </th>
                <th style={{ padding: "4px 6px", textAlign: "center", borderRight: `1px solid ${NAVY}`, borderBottom: `1px solid ${NAVY}`, width: "25%" }}>
                  SGST @ {halfRate}% (₹)
                </th>
              </>
            )}
            <th style={{ padding: "4px 6px", textAlign: "center", borderBottom: `1px solid ${NAVY}`, width: "25%" }}>
              TOTAL GST (₹)
            </th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td style={{ borderRight: `1px solid ${NAVY}`, padding: "5px 6px", textAlign: "center", fontWeight: "bold" }}>
              ₹{formatMoney(taxable)}
            </td>
            {hasIgst ? (
              <td colSpan={2} style={{ borderRight: `1px solid ${NAVY}`, padding: "5px 6px", textAlign: "center", fontWeight: "bold" }}>
                ₹{formatMoney(igstAmt)}
              </td>
            ) : (
              <>
                <td style={{ borderRight: `1px solid ${NAVY}`, padding: "5px 6px", textAlign: "center", fontWeight: "bold" }}>
                  ₹{formatMoney(cgstAmt)}
                </td>
                <td style={{ borderRight: `1px solid ${NAVY}`, padding: "5px 6px", textAlign: "center", fontWeight: "bold" }}>
                  ₹{formatMoney(sgstAmt)}
                </td>
              </>
            )}
            <td style={{ padding: "5px 6px", textAlign: "center", fontWeight: "bold" }}>
              ₹{formatMoney(totalGst)}
            </td>
          </tr>
        </tbody>
      </table>

      {/* ── GRAND TOTAL & AMOUNT IN WORDS ── */}
      <table style={{ borderCollapse: "collapse", width: "100%", marginBottom: "12px", border: `1px solid ${NAVY}` }}>
        <tbody>
          <tr>
            <td
              style={{
                background: NAVY,
                color: "#fff",
                padding: "6px 12px",
                fontWeight: "bold",
                fontSize: "12pt",
                textAlign: "center",
                width: "44%",
              }}
            >
              GRAND TOTAL
            </td>
            <td
              style={{
                background: "#fff",
                color: NAVY,
                padding: "6px 12px",
                fontWeight: "bold",
                fontSize: "13pt",
                textAlign: "center",
                borderLeft: `1px solid ${NAVY}`,
              }}
            >
              ₹{formatMoney(Number(invoice.grandTotal))}
            </td>
          </tr>
          <tr>
            <td colSpan={2} style={{ borderTop: `1px solid ${NAVY}`, padding: "6px 10px" }}>
              <div style={{ fontSize: "7.5pt", marginBottom: "2px" }}>Amount in Words:</div>
              <div style={{ fontSize: "10pt", fontWeight: "bold", textAlign: "center" }}>
                {invoice.amountInWords}
              </div>
            </td>
          </tr>
        </tbody>
      </table>

      {/* ── PAYMENT DETAILS + TERMS & CONDITIONS + SIGNATORY ── */}
      <div style={{ display: "flex", alignItems: "stretch", justifyContent: "space-between", gap: "12px", fontSize: "8pt", marginBottom: "18px" }}>
        <table style={{ borderCollapse: "collapse", width: "29%", border: `1px solid ${NAVY}` }}>
          <thead>
            <tr>
              <th colSpan={2} style={{ background: NAVY, color: "#fff", padding: "4px 6px", textAlign: "center", fontWeight: "bold" }}>
                PAYMENT DETAILS
              </th>
            </tr>
          </thead>
          <tbody>
            {[
              ["Mode of Payment", payModeVal],
              ["Transaction ID",  payTxnVal],
              ["Payment Date",    payDateVal],
              ["Bank Details",    payBankVal],
            ].map(([k, v]) => (
              <tr key={k}>
                <td style={{ padding: "3.5px 6px", width: "54%", verticalAlign: "top" }}>{k}</td>
                <td style={{ padding: "3.5px 6px", verticalAlign: "top" }}>: {v}</td>
              </tr>
            ))}
          </tbody>
        </table>

        <table style={{ borderCollapse: "collapse", width: "41%", border: `1px solid ${NAVY}` }}>
          <thead>
            <tr>
              <th style={{ background: NAVY, color: "#fff", padding: "4px 6px", textAlign: "center", fontWeight: "bold" }}>
                TERMS &amp; CONDITIONS
              </th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td style={{ padding: "5px 8px", lineHeight: "1.45", fontSize: "7.5pt", verticalAlign: "top" }}>
                <ol style={{ margin: 0, paddingLeft: "14px" }}>
                  <li>Check-out time is 11:00 AM.</li>
                  <li>Any damages to hotel property will be charged extra.</li>
                  <li>This is a computer generated invoice and does not require a physical signature.</li>
                  <li>Goods once sold / services rendered cannot be taken back.</li>
                </ol>
              </td>
            </tr>
          </tbody>
        </table>

        <div
          style={{
            width: "26%",
            textAlign: "center",
            display: "flex",
            flexDirection: "column",
            justifyContent: "space-between",
            padding: "4px 0",
          }}
        >
          <div style={{ fontSize: "9pt", fontWeight: 500 }}>For The Royal Heritage</div>
          <div style={{ borderTop: `1px solid ${NAVY}`, paddingTop: "4px", fontSize: "8.5pt", marginTop: "44px" }}>
            Authorized Signatory
          </div>
        </div>
      </div>

      {/* ── FOOTER ── */}
      <div style={{ display: "flex", alignItems: "center", gap: "12px", marginTop: "8px" }}>
        <div style={{ flex: 1, height: "1px", background: GOLD }} />
        <div style={{ textAlign: "center", fontStyle: "italic", color: NAVY, fontSize: "9pt", lineHeight: "1.4" }}>
          <div>Thank you for staying at The Royal Heritage.</div>
          <div>We look forward to welcoming you again.</div>
        </div>
        <div style={{ flex: 1, height: "1px", background: GOLD }} />
      </div>
    </div>
  );
}
