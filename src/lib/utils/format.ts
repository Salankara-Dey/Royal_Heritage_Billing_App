// Date and currency formatting utilities

/**
 * Format a date for display (Indian format: 23 Nov 2026)
 */
export function formatDate(date: Date | string): string {
  return new Date(date).toLocaleDateString("en-IN", {
    day:   "2-digit",
    month: "short",
    year:  "numeric",
  });
}

/**
 * Format a date as DD.MM.YYYY (invoice format)
 */
export function formatInvoiceDate(date: Date | string): string {
  const d = new Date(date);
  return [
    String(d.getDate()).padStart(2, "0"),
    String(d.getMonth() + 1).padStart(2, "0"),
    d.getFullYear(),
  ].join(".");
}

/**
 * Format INR currency (Indian numbering: ₹1,42,469)
 */
export function formatINR(amount: number, decimals = 2): string {
  return "₹" + amount.toLocaleString("en-IN", {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
}

/**
 * Calculate nights between two ISO date strings
 */
export function calculateNights(checkIn: string, checkOut: string): number {
  const a = new Date(checkIn);
  const b = new Date(checkOut);
  return Math.max(0, Math.round((b.getTime() - a.getTime()) / (1000 * 60 * 60 * 24)));
}

/**
 * Returns "2026-27" style Indian financial year for a given date
 */
export function getFinancialYear(date: Date = new Date()): string {
  const yr  = date.getFullYear();
  const mon = date.getMonth() + 1;
  const start = mon >= 4 ? yr : yr - 1;
  return `${start}-${String(start + 1).slice(-2)}`;
}

/**
 * Mask a string, showing only the last N characters
 */
export function maskString(value: string, visibleChars = 4, maskChar = "X"): string {
  if (value.length <= visibleChars) return value;
  return maskChar.repeat(value.length - visibleChars) + value.slice(-visibleChars);
}

/**
 * Validate GSTIN format
 */
export function isValidGSTIN(gstin: string): boolean {
  return /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/.test(gstin);
}

/**
 * Derive state name from GSTIN state code (first 2 digits)
 */
const STATE_CODES: Record<string, string> = {
  "01": "Jammu & Kashmir", "02": "Himachal Pradesh", "03": "Punjab",
  "04": "Chandigarh", "05": "Uttarakhand", "06": "Haryana",
  "07": "Delhi", "08": "Rajasthan", "09": "Uttar Pradesh",
  "10": "Bihar", "11": "Sikkim", "12": "Arunachal Pradesh",
  "13": "Nagaland", "14": "Manipur", "15": "Mizoram",
  "16": "Tripura", "17": "Meghalaya", "18": "Assam",
  "19": "West Bengal", "20": "Jharkhand", "21": "Odisha",
  "22": "Chhattisgarh", "23": "Madhya Pradesh", "24": "Gujarat",
  "27": "Maharashtra", "29": "Karnataka", "30": "Goa",
  "31": "Lakshadweep", "32": "Kerala", "33": "Tamil Nadu",
  "34": "Puducherry", "36": "Telangana", "37": "Andhra Pradesh",
};

export function stateFromGSTIN(gstin: string): string | null {
  const code = gstin.slice(0, 2);
  return STATE_CODES[code] ?? null;
}
