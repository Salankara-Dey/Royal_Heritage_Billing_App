// TypeScript type exports for the whole app

export type Role =
  | "ADMIN"
  | "MANAGER"
  | "FRONT_DESK"
  | "HOUSEKEEPING"
  | "ACCOUNTANT";

export type RoomStatus =
  | "AVAILABLE"
  | "OCCUPIED"
  | "RESERVED"
  | "DIRTY"
  | "CLEANING"
  | "MAINTENANCE"
  | "OUT_OF_ORDER";

export type CleanlinessStatus =
  | "CLEAN"
  | "DIRTY"
  | "CLEANING"
  | "INSPECTED";

export type BookingSource =
  | "DIRECT"
  | "WALK_IN"
  | "PHONE"
  | "BOOKING_COM"
  | "EXPEDIA"
  | "MAKEMYTRIP"
  | "OTA"
  | "REFERRAL";

export type ReservationStatus =
  | "PENDING"
  | "CONFIRMED"
  | "CHECKED_IN"
  | "CHECKED_OUT"
  | "CANCELLED"
  | "NO_SHOW";

export type PaymentMode =
  | "CASH"
  | "UPI"
  | "CARD"
  | "BANK_TRANSFER"
  | "ADVANCE_ADJUSTMENT";

export type PaymentStatus = "PENDING" | "PARTIAL" | "PAID" | "REFUNDED";

export type DocumentType =
  | "AADHAAR"
  | "PAN"
  | "PASSPORT"
  | "DRIVING_LICENSE"
  | "VOTER_ID"
  | "OTHER";

// ─── API response shapes ───────────────────────────────────────────────────

export interface RoomType {
  id:             string;
  name:           string;
  description?:   string;
  baseRate:       number;
  maxOccupancy:   number;
  amenities:      string[];
  gstRatePercent: number;
}

export interface Room {
  id:                string;
  number:            string;
  floor:             number;
  roomType:          RoomType;
  status:            RoomStatus;
  cleanlinessStatus?: CleanlinessStatus;
  notes?:            string;
}

export interface Guest {
  id:           string;
  name:         string;
  mobile:       string;
  email?:       string;
  nationality:  string;
  guestType:    "DOMESTIC" | "FOREIGN";
  gstin?:       string;
  idType?:      DocumentType;
  consentGiven: boolean;
}

export interface Reservation {
  id:           string;
  bookingRef:   string;
  guest:        Guest;
  room:         Room;
  checkInDate:  string;
  checkOutDate: string;
  totalNights:  number;
  numGuests:    number;
  ratePerNight: number;
  source:       string;
  advanceAmount:number;
  status:       ReservationStatus;
  notes?:       string;
}

export interface InvoiceLine {
  id:             string;
  slNo:           number;
  description:    string;
  quantity:       number;
  unitRate:       number;
  amount:         number;
  gstRatePercent: number;
  cgst:           number;
  sgst:           number;
  igst:           number;
}

export interface Invoice {
  id:             string;
  invoiceNumber:  string;
  invoiceDate:    string;
  reservation:    Reservation;
  guestName:      string;
  guestMobile:    string;
  guestAddress?:  string;
  guestGstin?:    string;
  placeOfSupply:  string;
  reverseCharge:  boolean;
  taxableAmount:  number;
  cgstAmount:     number;
  sgstAmount:     number;
  igstAmount:     number;
  totalGst:       number;
  grandTotal:     number;
  amountInWords:  string;
  paymentStatus:  PaymentStatus;
  lineItems:      InvoiceLine[];
}

// ─── Dashboard KPIs ────────────────────────────────────────────────────────

export interface DashboardKpis {
  availableRooms:   number;
  occupiedRooms:    number;
  reservedRooms:    number;
  occupancyPercent: number;
  arrivalsToday:    number;
  departuresToday:  number;
  revenueToday:     number;
  revenueMtd:       number;
  pendingPayments:  number;
  adr:              number; // Average Daily Rate
  revpar:           number; // Revenue Per Available Room
  avgLengthOfStay:  number;
  dirtyRooms:       number;
  maintenanceRooms: number;
  lowStockItems:    number;
}
