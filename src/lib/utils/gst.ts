// GST calculation engine – The Royal Heritage HMS
// All monetary values use Decimal strings to avoid floating-point errors.
// In a full implementation use a decimal library (e.g. decimal.js).

export type GstBreakdown = {
  taxableAmount:  number;   // pre-GST base
  cgstRate:       number;   // e.g. 2.5
  sgstRate:       number;   // e.g. 2.5
  igstRate:       number;   // 0 for intra-state
  cgstAmount:     number;
  sgstAmount:     number;
  igstAmount:     number;
  totalGst:       number;
  grandTotal:     number;
};

/**
 * Compute GST for a single line or aggregate amount.
 *
 * @param taxableAmount  - net amount before tax (₹)
 * @param gstPercent     - total GST rate (e.g. 5 for 5%)
 * @param isInterState   - true → IGST only; false → CGST+SGST
 */
export function computeGst(
  taxableAmount: number,
  gstPercent: number,
  isInterState = false,
): GstBreakdown {
  const halfRate = gstPercent / 2;
  const totalGst = round2(taxableAmount * (gstPercent / 100));

  if (isInterState) {
    return {
      taxableAmount: round2(taxableAmount),
      cgstRate: 0, sgstRate: 0, igstRate: gstPercent,
      cgstAmount: 0, sgstAmount: 0,
      igstAmount: totalGst,
      totalGst,
      grandTotal: round2(taxableAmount + totalGst),
    };
  }

  const cgst = round2(taxableAmount * (halfRate / 100));
  const sgst = round2(totalGst - cgst); // ensures cgst + sgst = totalGst
  return {
    taxableAmount: round2(taxableAmount),
    cgstRate: halfRate, sgstRate: halfRate, igstRate: 0,
    cgstAmount: cgst,
    sgstAmount: sgst,
    igstAmount: 0,
    totalGst,
    grandTotal: round2(taxableAmount + totalGst),
  };
}

/**
 * Determine the GST rate for accommodation based on the per-night tariff.
 * India GST rules (verify with CA before go-live):
 *   < ₹1,000  per night → 0%
 *   ₹1,000 – ₹7,500    → 12%  (as of latest notification)
 *   > ₹7,500            → 18%
 *
 * Store effective dates in DB (TaxRate table) rather than hard-coding.
 */
export function accommodationGstRate(ratePerNight: number): number {
  if (ratePerNight < 1000) return 0;
  if (ratePerNight <= 7500) return 12;
  return 18;
}

// NOTE: The sample invoice applies 5% (2.5% + 2.5%) on ₹2,800/night.
// This was the rate applicable at the time the sample was prepared.
// The rate above reflects 2024-2025 notifications. ALWAYS confirm with CA.

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

// ─── Invoice number generator ───────────────────────────────────────────────

/**
 * Returns the financial year string for a given date.
 * Indian FY: April → March.
 * e.g. 2026-11-23 → "2026-27"
 */
export function financialYear(date: Date = new Date()): string {
  const yr  = date.getFullYear();
  const mon = date.getMonth() + 1; // 1-indexed
  const start = mon >= 4 ? yr : yr - 1;
  return `${start}-${String(start + 1).slice(-2)}`;
}

/**
 * Build an invoice number from components.
 * Format: RH/2026-27/1132
 */
export function buildInvoiceNumber(fy: string, seq: number): string {
  return `RH/${fy}/${seq}`;
}

// ─── Amount in words (Indian numbering) ─────────────────────────────────────

const ONES = [
  "", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine",
  "Ten", "Eleven", "Twelve", "Thirteen", "Fourteen", "Fifteen", "Sixteen",
  "Seventeen", "Eighteen", "Nineteen",
];
const TENS = ["", "", "Twenty", "Thirty", "Forty", "Fifty", "Sixty", "Seventy", "Eighty", "Ninety"];

function belowThousand(n: number): string {
  if (n === 0) return "";
  if (n < 20) return ONES[n]!;
  if (n < 100) return TENS[Math.floor(n / 10)]! + (n % 10 ? " " + ONES[n % 10]! : "");
  return ONES[Math.floor(n / 100)]! + " Hundred" + (n % 100 ? " " + belowThousand(n % 100) : "");
}

export function amountInWords(amount: number): string {
  const rupees = Math.floor(amount);
  const paise  = Math.round((amount - rupees) * 100);

  const crore  = Math.floor(rupees / 10_000_000);
  const lakh   = Math.floor((rupees % 10_000_000) / 100_000);
  const thous  = Math.floor((rupees % 100_000) / 1_000);
  const rem    = rupees % 1_000;

  const parts: string[] = [];
  if (crore) parts.push(belowThousand(crore) + " Crore");
  if (lakh)  parts.push(belowThousand(lakh)  + " Lakh");
  if (thous) parts.push(belowThousand(thous) + " Thousand");
  if (rem)   parts.push(belowThousand(rem));

  let words = (parts.join(" ") || "Zero") + " Rupees";
  if (paise) words += " and " + belowThousand(paise) + " Paise";
  words += " Only";
  return words;
}
