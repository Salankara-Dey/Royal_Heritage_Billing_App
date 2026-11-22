// Invoice PDF Template – The Royal Heritage
// Server-side React component rendered to HTML then captured as PDF

import { Invoice } from "@/types";
import { amountInWords } from "@/lib/utils/gst";

interface Props {
  invoice: Invoice;
}

export default function InvoicePDF({ invoice }: Props) {
  const r = invoice.reservation;

  return (
    <div
      style={{
        fontFamily: "Georgia, serif",
        color: "#1B2D6B",
        width: "210mm",
        minHeight: "297mm",
        margin: "0 auto",
        padding: "12mm 14mm",
        fontSize: "10pt",
        background: "#fff",
      }}
    >
      {/* ── HEADER ── */}
      <div style={{ textAlign: "center", borderBottom: "3px solid #D4A017", paddingBottom: "8px", marginBottom: "8px" }}>
        {/* Logo would be <img src="/logos/logo-gold-black.png" /> */}
        <div style={{ fontSize: "22pt", fontWeight: "bold", letterSpacing: "2px" }}>
          THE ROYAL HERITAGE
        </div>
        <div style={{ color: "#D4A017", fontStyle: "italic", fontSize: "10pt", letterSpacing: "3px" }}>
          LUXURY STAYS, ROYAL EXPERIENCES
        </div>
        <div style={{ position: "absolute", top: "12mm", right: "14mm", textAlign: "right" }}>
          <div style={{ fontSize: "13pt", fontWeight: "bold", border: "2px solid #1B2D6B", padding: "4px 8px" }}>
            TAX INVOICE
          </div>
          <div style={{ fontSize: "7pt", color: "#666" }}>(ORIGINAL FOR RECIPIENT)</div>
        </div>
      </div>

      {/* ── HOTEL ADDRESS + INVOICE META ── */}
      <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "10px" }}>
        {/* Left: Hotel info */}
        <div style={{ fontSize: "8pt", lineHeight: "1.6" }}>
          <div>📍 Plot No. 516/1749/3/10/3486, Near Royal Enfield Showroom,</div>
          <div>&nbsp;&nbsp;&nbsp;KIIT Road, Patia, Bhubaneswar – 751024, Odisha, India</div>
          <div>GSTIN: 21GREPP9662L1Z6</div>
          <div>📞 +91 78540 23335</div>
          <div>✉ stayroyalheritage@gmail.com</div>
        </div>

        {/* Right: Invoice details box */}
        <table style={{ borderCollapse: "collapse", fontSize: "8.5pt", minWidth: "200px" }}>
          <tbody>
            {[
              ["Invoice No.",       invoice.invoiceNumber],
              ["Invoice Date",      new Date(invoice.invoiceDate).toLocaleDateString("en-IN", { day: "2-digit", month: "2-digit", year: "numeric" })],
              ["Place of Supply",   invoice.placeOfSupply],
              ["Reverse Charge",    invoice.reverseCharge ? "Yes" : "No"],
              ["Invoice Type",      "Accommodation"],
            ].map(([k, v]) => (
              <tr key={k}>
                <td style={{ border: "1px solid #1B2D6B", padding: "3px 6px", fontWeight: "bold", background: "#eef1f7" }}>{k}</td>
                <td style={{ border: "1px solid #1B2D6B", padding: "3px 6px" }}>{v}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* ── GUEST + STAY DETAILS ── */}
      <div style={{ display: "flex", gap: "12px", marginBottom: "10px" }}>
        {/* Bill To */}
        <table style={{ borderCollapse: "collapse", flex: 1, fontSize: "8.5pt" }}>
          <thead>
            <tr>
              <th colSpan={2} style={{ background: "#1B2D6B", color: "#D4A017", padding: "5px 8px", textAlign: "left" }}>
                BILL TO (GUEST DETAILS)
              </th>
            </tr>
          </thead>
          <tbody>
            {[
              ["Guest Name", invoice.guestName],
              ["Mobile",     invoice.guestMobile],
              ["Address",    invoice.guestAddress ?? "—"],
              ["GST No.",    invoice.guestGstin   ?? "—"],
            ].map(([k, v]) => (
              <tr key={k}>
                <td style={{ border: "1px solid #ccc", padding: "3px 6px", fontWeight: "bold", width: "80px" }}>{k}</td>
                <td style={{ border: "1px solid #ccc", padding: "3px 6px" }}>: {v}</td>
              </tr>
            ))}
          </tbody>
        </table>

        {/* Stay Details */}
        <table style={{ borderCollapse: "collapse", flex: 1, fontSize: "8.5pt" }}>
          <thead>
            <tr>
              <th colSpan={2} style={{ background: "#1B2D6B", color: "#D4A017", padding: "5px 8px", textAlign: "left" }}>
                STAY DETAILS
              </th>
            </tr>
          </thead>
          <tbody>
            {[
              ["Check-in Date",     new Date(r.checkInDate).toLocaleDateString("en-IN", { day: "2-digit", month: "2-digit", year: "numeric" })],
              ["Check-out Date",    new Date(r.checkOutDate).toLocaleDateString("en-IN", { day: "2-digit", month: "2-digit", year: "numeric" })],
              ["Total Stay",        `${r.totalNights} Night${r.totalNights > 1 ? "s" : ""}`],
              ["Room No.",          r.room.number],
              ["Room Type",         r.room.roomType.name],
              ["No. of Guests",     String(r.numGuests)],
              ["Booking Reference", r.bookingRef],
            ].map(([k, v]) => (
              <tr key={k}>
                <td style={{ border: "1px solid #ccc", padding: "3px 6px", fontWeight: "bold", width: "110px" }}>{k}</td>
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
            {["SL. NO.", "DESCRIPTION", "QTY", "RATE (₹)", "AMOUNT (₹)"].map(h => (
              <th key={h} style={{ padding: "5px 6px", textAlign: h === "DESCRIPTION" ? "left" : "right", border: "1px solid #1B2D6B" }}>
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {invoice.lineItems.map(line => (
            <tr key={line.id}>
              <td style={{ border: "1px solid #ccc", padding: "4px 6px", textAlign: "center" }}>{line.slNo}</td>
              <td style={{ border: "1px solid #ccc", padding: "4px 6px" }}>{line.description}</td>
              <td style={{ border: "1px solid #ccc", padding: "4px 6px", textAlign: "right" }}>{line.quantity}</td>
              <td style={{ border: "1px solid #ccc", padding: "4px 6px", textAlign: "right" }}>
                {Number(line.unitRate).toLocaleString("en-IN", { minimumFractionDigits: 2 })}
              </td>
              <td style={{ border: "1px solid #ccc", padding: "4px 6px", textAlign: "right" }}>
                {Number(line.amount).toLocaleString("en-IN", { minimumFractionDigits: 2 })}
              </td>
            </tr>
          ))}
          {/* Blank row */}
          <tr>
            <td colSpan={5} style={{ border: "1px solid #ccc", height: "20px" }} />
          </tr>
          {/* Subtotal */}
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
          <tr style={{ background: "#1B2D6B", color: "#fff" }}>
            {["TAXABLE VALUE (₹)", "CGST @ 2.5% (₹)", "SGST @ 2.5% (₹)", "TOTAL GST (₹)"].map(h => (
              <th key={h} style={{ padding: "5px 6px", textAlign: "center", border: "1px solid #1B2D6B" }}>{h}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          <tr>
            {[invoice.taxableAmount, invoice.cgstAmount, invoice.sgstAmount, invoice.totalGst].map((v, i) => (
              <td key={i} style={{ border: "1px solid #ccc", padding: "4px 6px", textAlign: "center" }}>
                {Number(v).toLocaleString("en-IN", { minimumFractionDigits: 2 })}
              </td>
            ))}
          </tr>
        </tbody>
      </table>

      {/* ── GRAND TOTAL ── */}
      <table style={{ borderCollapse: "collapse", width: "100%", fontSize: "10pt", marginBottom: "8px" }}>
        <tr style={{ background: "#1B2D6B", color: "#fff" }}>
          <td colSpan={3} style={{ padding: "7px 10px", fontWeight: "bold", fontSize: "12pt", letterSpacing: "1px" }}>
            GRAND TOTAL
          </td>
          <td style={{ padding: "7px 10px", fontWeight: "bold", fontSize: "12pt", textAlign: "right" }}>
            ₹ {Number(invoice.grandTotal).toLocaleString("en-IN", { minimumFractionDigits: 2 })}
          </td>
        </tr>
        <tr>
          <td colSpan={4} style={{ border: "1px solid #ccc", padding: "5px 8px", fontSize: "8.5pt", fontStyle: "italic" }}>
            <strong>Amount in Words:</strong><br />
            {invoice.amountInWords}
          </td>
        </tr>
      </table>

      {/* ── PAYMENT DETAILS + T&C ── */}
      <div style={{ display: "flex", gap: "12px", fontSize: "8.5pt", marginBottom: "8px" }}>
        <table style={{ borderCollapse: "collapse", flex: 1 }}>
          <thead>
            <tr>
              <th colSpan={2} style={{ background: "#1B2D6B", color: "#D4A017", padding: "4px 6px", textAlign: "left" }}>
                PAYMENT DETAILS
              </th>
            </tr>
          </thead>
          <tbody>
            {[
              ["Mode of Payment", "Cash / UPI"],
              ["Transaction ID",  "—"],
              ["Payment Date",    new Date(invoice.invoiceDate).toLocaleDateString("en-IN", { day: "2-digit", month: "2-digit", year: "numeric" })],
              ["Bank Details",    "—"],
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
              <th style={{ background: "#1B2D6B", color: "#D4A017", padding: "4px 6px", textAlign: "left" }}>
                TERMS &amp; CONDITIONS
              </th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td style={{ border: "1px solid #ccc", padding: "5px 6px", lineHeight: "1.7" }}>
                <ol style={{ margin: 0, paddingLeft: "14px" }}>
                  <li>Check-out time is 11:00 AM.</li>
                  <li>Any damages to hotel property will be charged extra.</li>
                  <li>This is a computer generated invoice and does not require a physical signature.</li>
                  <li>Cancellation / refund policy applies as per booking source.</li>
                </ol>
              </td>
            </tr>
          </tbody>
        </table>

        <div style={{ flex: 1, textAlign: "center", padding: "10px 0" }}>
          <div style={{ marginBottom: "40px", fontStyle: "italic", fontSize: "9pt" }}>For The Royal Heritage</div>
          <div style={{ borderTop: "1px solid #333", paddingTop: "4px", fontSize: "8pt" }}>Authorized Signatory</div>
        </div>
      </div>

      {/* ── FOOTER ── */}
      <div style={{ textAlign: "center", borderTop: "2px solid #D4A017", paddingTop: "8px", fontStyle: "italic", color: "#1B2D6B", fontSize: "9pt" }}>
        Thank you for staying at The Royal Heritage. We look forward to welcoming you again.
        <div style={{ borderBottom: "1px solid #D4A017", marginTop: "4px" }} />
      </div>
    </div>
  );
}
