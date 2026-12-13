import { computeGst } from "./gst";

export interface FolioSummary {
  roomSubtotal: number;
  roomTax: number;
  incidentalsSubtotal: number;
  incidentalsTax: number;
  taxTotal: number;
  grandTotal: number;
  advanceAmount: number;
  paidTotal: number;
  balanceDue: number;
}

export type NumLike = number | string | { toString(): string };

export function computeReservationFolio(reservation: {
  totalNights: number;
  ratePerNight: NumLike;
  advanceAmount?: NumLike | null;
  room: { roomType: { gstRatePercent: NumLike } };
  charges?: Array<{
    amount: NumLike;
    discountAmount?: NumLike | null;
    gstRatePercent: NumLike;
  }>;
  invoice?: {
    grandTotal: NumLike;
    taxableAmount: NumLike;
    totalGst: NumLike;
    payments?: Array<{ amount: NumLike; isRefund?: boolean }>;
  } | null;
  payments?: Array<{ amount: NumLike; isRefund?: boolean }>;
}): FolioSummary {
  const nights = reservation.totalNights;
  const rate = Number(reservation.ratePerNight);
  const roomSubtotal = Math.round(nights * rate * 100) / 100;
  const roomGstRate = Number(reservation.room?.roomType?.gstRatePercent ?? 12);
  const roomTax = computeGst(roomSubtotal, roomGstRate).totalGst;

  let incidentalsSubtotal = 0;
  let incidentalsTax = 0;
  for (const ch of reservation.charges ?? []) {
    const amt = Math.max(0, Number(ch.amount) - Number(ch.discountAmount ?? 0));
    incidentalsSubtotal += amt;
    incidentalsTax += computeGst(amt, Number(ch.gstRatePercent ?? 18)).totalGst;
  }
  incidentalsSubtotal = Math.round(incidentalsSubtotal * 100) / 100;
  incidentalsTax = Math.round(incidentalsTax * 100) / 100;

  const taxTotal = reservation.invoice
    ? Number(reservation.invoice.totalGst)
    : Math.round((roomTax + incidentalsTax) * 100) / 100;

  const grandTotal = reservation.invoice
    ? Number(reservation.invoice.grandTotal)
    : Math.round(roomSubtotal + incidentalsSubtotal + taxTotal);

  const invoicePayments = (reservation.invoice?.payments ?? []).reduce(
    (s, p) => s + (p.isRefund ? -Number(p.amount) : Number(p.amount)),
    0
  );
  const advanceAmount = Number(reservation.advanceAmount ?? 0);
  const paidTotal = reservation.invoice
    ? Math.round(invoicePayments * 100) / 100
    : Math.round(advanceAmount * 100) / 100;

  const balanceDue = Math.max(0, Math.round((grandTotal - paidTotal) * 100) / 100);

  return {
    roomSubtotal,
    roomTax,
    incidentalsSubtotal,
    incidentalsTax,
    taxTotal,
    grandTotal,
    advanceAmount,
    paidTotal,
    balanceDue,
  };
}
