// Invoice PDF / Printable Template – The Royal Heritage
import React from "react";

interface Props {
  invoice: any;
}

export default function InvoicePDF({ invoice }: Props) {
  const r = invoice.reservation;
  const lastPayment = invoice.payments?.[0];
  const hasIgst = Number(invoice.igstAmount) > 0;

  const firstRate = Number(invoice.lineItems?.[0]?.gstRatePercent ?? 5);
  const halfRate = firstRate / 2;

  return (
    <div
      id="printable-invoice"
      style={{
        fontFamily: "Georgia, serif",
        color: "#1B2D6B",
        width: "100%",
        maxWidth: "210mm",
        margin: "0 auto",
        padding: "10mm 12mm",
        fontSize: "10pt",
        background: "#fff",
        position: "relative",
        border: "1px solid #d4a017",
      }}
    >
      {/* ── HEADER ── */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          borderBottom: "3px solid #D4A017",
          paddingBottom: "10px",
          marginBottom: "10px",
        }}
      >
        <div style={{ width: "85px" }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/logos/logo.jpg"
            alt="The Royal Heritage"
            style={{ width: "68px", height: "68px", objectFit: "cover", borderRadius: "8px" }}
          />
        </div>

        <div style={{ textAlign: "center", flex: 1 }}>
          <div style={{ fontSize: "20pt", fontWeight: "bold", letterSpacing: "2px", color: "#1B2D6B" }}>
            THE ROYAL HERITAGE
          </div>
          <div style={{ color: "#D4A017", fontStyle: "italic", fontSize: "9.5pt", letterSpacing: "2.5px" }}>
            LUXURY STAYS, ROYAL EXPERIENCES
          </div>
        </div>

        <div style={{ textAlign: "right", minWidth: "135px" }}>
          <div
            style={{
              fontSize: "12pt",
              fontWeight: "bold",
              border: "2px solid #1B2D6B",
              padding: "4px 8px",
              display: "inline-block",
            }}
          >
            TAX INVOICE
          </div>
          <div style={{ fontSize: "7pt", color: "#555", marginTop: "2px" }}>
            (ORIGINAL FOR RECIPIENT)
          </div>
        </div>
      </div>

      {/* ── HOTEL ADDRESS + INVOICE META ── */}
      <div style={{ display: "flex", justifyContent: "space-between", gap: "12px", marginBottom: "10px" }}>
        <div style={{ fontSize: "8.5pt", lineHeight: "1.6", flex: 1 }}>
          <div>Plot No. 516/1749/3/10/3486, Near Royal Enfield Showroom,</div>
          <div>KIIT Road, Patia, Bhubaneswar – 751024, Odisha, India</div>
          <div><strong>GSTIN:</strong> 21GREPP9662L1Z6</div>
          <div><strong>Phone:</strong> +91 78540 23335</div>
          <div><strong>Email:</strong> stayroyalheritage@gmail.com</div>
        </div>

        <table style={{ borderCollapse: "collapse", fontSize: "8.5pt", minWidth: "230px" }}>
          <tbody>
            {[
              ["Invoice No.",     invoice.invoiceNumber],
              ["Invoice Date",    new Date(invoice.invoiceDate).toLocaleDateString("en-IN", { day: "2-digit", month: "2-digit", year: "numeric" })],
              ["Place of Supply", invoice.placeOfSupply],
              ["Reverse Charge",  invoice.reverseCharge ? "Yes" : "No"],
              ["Invoice Type",    invoice.invoiceType ?? "Accommodation"],
            ].map(([k, v]) => (
              <tr key={k}>
                <td style={{ border: "1px solid #1B2D6B", padding: "3px 6px", fontWeight: "bold", background: "#1B2D6B", color: "#fff" }}>
                  {k}
                </td>
                <td style={{ border: "1px solid #1B2D6B", padding: "3px 6px" }}>{v}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* ── GUEST + STAY DETAILS ── */}
      <div style={{ display: "flex", gap: "12px", marginBottom: "10px" }}>
        <table style={{ borderCollapse: "collapse", flex: 1, fontSize: "8.5pt" }}>
          <thead>
            <tr>
              <th colSpan={2} style={{ background: "#1B2D6B", color: "#fff", padding: "5px 8px", textAlign: "left" }}>
                BILL TO (GUEST DETAILS)
              </th>
            </tr>
          </thead>
          <tbody>
            {[
              ["Guest Name", invoice.guestName],
              ["Mobile",     `+91 ${invoice.guestMobile}`],
              ["Address",    invoice.guestAddress || "—"],
              ["GST No.",    invoice.guestGstin || "—"],
            ].map(([k, v]) => (
              <tr key={k}>
                <td style={{ border: "1px solid #ccc", padding: "3px 6px", fontWeight: "bold", width: "85px" }}>{k}</td>
                <td style={{ border: "1px solid #ccc", padding: "3px 6px" }}>: {v}</td>
              </tr>
            ))}
          </tbody>
        </table>

        <table style={{ borderCollapse: "collapse", flex: 1, fontSize: "8.5pt" }}>
          <thead>
            <tr>
              <th colSpan={2} style={{ background: "#1B2D6B", color: "#fff", padding: "5px 8px", textAlign: "left" }}>
                STAY DETAILS
              </th>
            </tr>
          </thead>
          <tbody>
            {[
              ["Check-in Date",     r ? new Date(r.checkInDate).toLocaleDateString("en-IN", { day: "2-digit", month: "2-digit", year: "numeric" }) : "—"],
              ["Check-out Date",    r ? new Date(r.checkOutDate).toLocaleDateString("en-IN", { day: "2-digit", month: "2-digit", year: "numeric" }) : "—"],
              ["Total Stay",        r ? `${r.totalNights} Night${r.totalNights > 1 ? "s" : ""}` : "—"],
              ["Room No.",          r?.room?.number ?? "—"],
              ["Room Type",         r?.room?.roomType?.name ?? "—"],
              ["No. of Guests",     r ? String(r.numGuests) : "1"],
              ["Booking Reference", r?.bookingRef ?? "—"],
            ].map(([k, v]) => (
              <tr key={k}>
                <td style={{ border: "1px solid #ccc", padding: "3px 6px", fontWeight: "bold", width: "115px" }}>{k}</td>
                <td style={{ border: "1px solid #ccc", padding: "3px 6px" }}>: {v}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* ── LINE ITEMS TABLE ── */}
      <table style={{ borderCollapse: "collapse", width: "100%", fontSize: "8.5pt", marginBottom: "8px" }}>
        <thead>
          <tr style={{ background: "#1B2D6B", color: "#fff" }}>
            {["SL. NO.", "DESCRIPTION", "QTY", "RATE (₹)", "AMOUNT (₹)"].map((h) => (
              <th
                key={h}
                style={{
                  padding: "5px 6px",
                  textAlign: h === "DESCRIPTION" ? "left" : h === "SL. NO." ? "center" : "right",
                  border: "1px solid #1B2D6B",
                }}
              >
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {(invoice.lineItems ?? []).map((line: any) => (
            <tr key={line.id}>
              <td style={{ border: "1px solid #ccc", padding: "4px 6px", textAlign: "center" }}>{line.slNo}</td>
              <td style={{ border: "1px solid #ccc", padding: "4px 6px" }}>{line.description}</td>
              <td style={{ border: "1px solid #ccc", padding: "4px 6px", textAlign: "right" }}>{Number(line.quantity)}</td>
              <td style={{ border: "1px solid #ccc", padding: "4px 6px", textAlign: "right" }}>
                {Number(line.unitRate).toLocaleString("en-IN", { minimumFractionDigits: 2 })}
              </td>
              <td style={{ border: "1px solid #ccc", padding: "4px 6px", textAlign: "right" }}>
                {Number(line.amount).toLocaleString("en-IN", { minimumFractionDigits: 2 })}
              </td>
            </tr>
          ))}
          <tr>
            <td colSpan={4} style={{ border: "1px solid #ccc", padding: "4px 6px", fontWeight: "bold", textAlign: "right" }}>
              SUBTOTAL (TAXABLE VALUE)
            </td>
            <td style={{ border: "1px solid #ccc", padding: "4px 6px", textAlign: "right", fontWeight: "bold" }}>
              ₹ {Number(invoice.taxableAmount).toLocaleString("en-IN", { minimumFractionDigits: 2 })}
            </td>
          </tr>
        </tbody>
      </table>

      {/* ── GST BREAKUP ── */}
      <table style={{ borderCollapse: "collapse", width: "100%", fontSize: "8.5pt", marginBottom: "8px" }}>
        <thead>
          <tr style={{ background: "#eef1f7", color: "#1B2D6B" }}>
            <th colSpan={4} style={{ padding: "4px 6px", textAlign: "center", border: "1px solid #1B2D6B" }}>
              GST BREAKUP
            </th>
          </tr>
          <tr style={{ background: "#fff", color: "#1B2D6B" }}>
            <th style={{ padding: "4px 6px", textAlign: "center", border: "1px solid #ccc" }}>TAXABLE VALUE (₹)</th>
            {hasIgst ? (
              <th colSpan={2} style={{ padding: "4px 6px", textAlign: "center", border: "1px solid #ccc" }}>
                IGST @ {firstRate}% (₹)
              </th>
            ) : (
              <>
                <th style={{ padding: "4px 6px", textAlign: "center", border: "1px solid #ccc" }}>
                  CGST @ {halfRate}% (₹)
                </th>
                <th style={{ padding: "4px 6px", textAlign: "center", border: "1px solid #ccc" }}>
                  SGST @ {halfRate}% (₹)
                </th>
              </>
            )}
            <th style={{ padding: "4px 6px", textAlign: "center", border: "1px solid #ccc" }}>TOTAL GST (₹)</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td style={{ border: "1px solid #ccc", padding: "4px 6px", textAlign: "center" }}>
              {Number(invoice.taxableAmount).toLocaleString("en-IN", { minimumFractionDigits: 2 })}
            </td>
            {hasIgst ? (
              <td colSpan={2} style={{ border: "1px solid #ccc", padding: "4px 6px", textAlign: "center" }}>
                {Number(invoice.igstAmount).toLocaleString("en-IN", { minimumFractionDigits: 2 })}
              </td>
            ) : (
              <>
                <td style={{ border: "1px solid #ccc", padding: "4px 6px", textAlign: "center" }}>
                  {Number(invoice.cgstAmount).toLocaleString("en-IN", { minimumFractionDigits: 2 })}
                </td>
                <td style={{ border: "1px solid #ccc", padding: "4px 6px", textAlign: "center" }}>
                  {Number(invoice.sgstAmount).toLocaleString("en-IN", { minimumFractionDigits: 2 })}
                </td>
              </>
            )}
            <td style={{ border: "1px solid #ccc", padding: "4px 6px", textAlign: "center" }}>
              {Number(invoice.totalGst).toLocaleString("en-IN", { minimumFractionDigits: 2 })}
            </td>
          </tr>
        </tbody>
      </table>

      {/* ── GRAND TOTAL ── */}
      <table style={{ borderCollapse: "collapse", width: "100%", fontSize: "10pt", marginBottom: "10px" }}>
        <tbody>
          <tr style={{ background: "#1B2D6B", color: "#fff" }}>
            <td colSpan={3} style={{ padding: "7px 10px", fontWeight: "bold", fontSize: "11.5pt", letterSpacing: "1px" }}>
              GRAND TOTAL ({invoice.paymentStatus})
            </td>
            <td style={{ padding: "7px 10px", fontWeight: "bold", fontSize: "11.5pt", textAlign: "right" }}>
              ₹ {Number(invoice.grandTotal).toLocaleString("en-IN", { minimumFractionDigits: 2 })}
            </td>
          </tr>
          <tr>
            <td colSpan={4} style={{ border: "1px solid #ccc", padding: "5px 8px", fontSize: "8.5pt", fontStyle: "italic" }}>
              <strong>Amount in Words:</strong> {invoice.amountInWords}
            </td>
          </tr>
        </tbody>
      </table>

      {/* ── PAYMENT DETAILS + T&C ── */}
      <div style={{ display: "flex", gap: "12px", fontSize: "8pt", marginBottom: "10px" }}>
        <table style={{ borderCollapse: "collapse", flex: 1 }}>
          <thead>
            <tr>
              <th colSpan={2} style={{ background: "#1B2D6B", color: "#fff", padding: "4px 6px", textAlign: "left" }}>
                PAYMENT DETAILS
              </th>
            </tr>
          </thead>
          <tbody>
            {[
              ["Mode of Payment", lastPayment ? lastPayment.mode.replace("_", " ") : "Pending"],
              ["Transaction ID",  lastPayment?.transactionId || "—"],
              ["Payment Date",    lastPayment ? new Date(lastPayment.paidAt).toLocaleDateString("en-IN") : "—"],
              ["Bank Details",    lastPayment?.bankReference || "—"],
            ].map(([k, v]) => (
              <tr key={k}>
                <td style={{ border: "1px solid #ccc", padding: "3px 5px", fontWeight: "bold" }}>{k}</td>
                <td style={{ border: "1px solid #ccc", padding: "3px 5px" }}>: {v}</td>
              </tr>
            ))}
          </tbody>
        </table>

        <table style={{ borderCollapse: "collapse", flex: 1.5 }}>
          <thead>
            <tr>
              <th style={{ background: "#1B2D6B", color: "#fff", padding: "4px 6px", textAlign: "left" }}>
                TERMS &amp; CONDITIONS
              </th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td style={{ border: "1px solid #ccc", padding: "5px 6px", lineHeight: "1.55" }}>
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

        <div style={{ flex: 0.9, textAlign: "center", padding: "10px 4px", display: "flex", flexDirection: "column", justifyContent: "space-between" }}>
          <div style={{ fontStyle: "italic", fontSize: "8.5pt" }}>For The Royal Heritage</div>
          <div style={{ borderTop: "1px solid #333", paddingTop: "4px", fontSize: "8pt" }}>Authorized Signatory</div>
        </div>
      </div>

      {/* ── FOOTER ── */}
      <div style={{ textAlign: "center", borderTop: "2px solid #D4A017", paddingTop: "8px", fontStyle: "italic", color: "#1B2D6B", fontSize: "9pt" }}>
        Thank you for staying at The Royal Heritage. We look forward to welcoming you again.
      </div>
    </div>
  );
}
