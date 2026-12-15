// Runtime idempotent initial-data bootstrapper.
// Ensures a newly-provisioned empty database (with schema pushed) automatically gets
// initial rooms, room types, GST slabs, services, hotel profile, and default admin account
// without overwriting existing client data or passwords.

import bcrypt from "bcryptjs";
import { prisma } from "@/lib/db/prisma";

const globalForSeed = globalThis as unknown as {
  rhSeedPromise?: Promise<void>;
  rhSeeded?: boolean;
};

async function runIdempotentSeed(): Promise<void> {
  const existingUsers = await prisma.user.count();
  if (existingUsers > 0) {
    globalForSeed.rhSeeded = true;
    return;
  }

  // Room types
  const standard = await prisma.roomType.upsert({
    where: { name: "Standard Room" },
    update: {},
    create: {
      name: "Standard Room",
      description: "Comfortable room with all basic amenities",
      baseRate: 1800,
      maxOccupancy: 2,
      amenities: JSON.stringify(["AC", "TV", "WiFi", "Attached Bathroom", "Hot Water"]),
      gstRatePercent: 12,
    },
  });

  const deluxe = await prisma.roomType.upsert({
    where: { name: "Deluxe Room" },
    update: {},
    create: {
      name: "Deluxe Room",
      description: "Spacious room with premium furnishings",
      baseRate: 2800,
      maxOccupancy: 2,
      amenities: JSON.stringify(["AC", "LED TV", "WiFi", "King Bed", "Mini Fridge", "Balcony", "Hot Water"]),
      gstRatePercent: 12,
    },
  });

  const suite = await prisma.roomType.upsert({
    where: { name: "Suite" },
    update: {},
    create: {
      name: "Suite",
      description: "Luxury suite with separate living area",
      baseRate: 4500,
      maxOccupancy: 3,
      amenities: JSON.stringify(["AC", "65\" LED TV", "WiFi", "King Bed", "Mini Bar", "Jacuzzi", "Living Area", "Hot Water"]),
      gstRatePercent: 18,
    },
  });

  const roomsData = [
    { number: "101", floor: 1, roomTypeId: standard.id },
    { number: "102", floor: 1, roomTypeId: standard.id },
    { number: "103", floor: 1, roomTypeId: deluxe.id },
    { number: "104", floor: 1, roomTypeId: standard.id },
    { number: "105", floor: 1, roomTypeId: deluxe.id },
    { number: "201", floor: 2, roomTypeId: standard.id },
    { number: "202", floor: 2, roomTypeId: standard.id },
    { number: "203", floor: 2, roomTypeId: deluxe.id },
    { number: "204", floor: 2, roomTypeId: deluxe.id },
    { number: "205", floor: 2, roomTypeId: deluxe.id },
    { number: "301", floor: 3, roomTypeId: suite.id },
    { number: "302", floor: 3, roomTypeId: deluxe.id },
    { number: "303", floor: 3, roomTypeId: deluxe.id },
    { number: "304", floor: 3, roomTypeId: suite.id },
    { number: "305", floor: 3, roomTypeId: suite.id },
  ];

  for (const r of roomsData) {
    await prisma.room.upsert({
      where: { number: r.number },
      update: {},
      create: r,
    });
  }

  const taxCount = await prisma.taxRate.count();
  if (taxCount === 0) {
    await prisma.taxRate.createMany({
      data: [
        { name: "Accommodation upto Rs1000/night", cgstPercent: 0, sgstPercent: 0, igstPercent: 0, effectiveFrom: new Date("2024-04-01") },
        { name: "Accommodation Rs1001-Rs7500/night", cgstPercent: 6, sgstPercent: 6, igstPercent: 0, effectiveFrom: new Date("2024-04-01") },
        { name: "Accommodation above Rs7500/night", cgstPercent: 9, sgstPercent: 9, igstPercent: 0, effectiveFrom: new Date("2024-04-01") },
      ],
    });
  }

  const services = [
    { name: "Extra Bed", defaultRate: 500, gstRatePercent: 12 },
    { name: "Laundry", defaultRate: 100, gstRatePercent: 18 },
    { name: "Room Service", defaultRate: 0, gstRatePercent: 5 },
    { name: "Minibar", defaultRate: 0, gstRatePercent: 18 },
    { name: "Late Checkout", defaultRate: 500, gstRatePercent: 12 },
    { name: "Early Checkin", defaultRate: 500, gstRatePercent: 12 },
    { name: "Airport Transfer", defaultRate: 800, gstRatePercent: 5 },
    { name: "Damages", defaultRate: 0, gstRatePercent: 18 },
    { name: "Miscellaneous", defaultRate: 0, gstRatePercent: 18 },
  ];
  for (const s of services) {
    await prisma.serviceItem.upsert({
      where: { name: s.name },
      update: {},
      create: s,
    });
  }

  const settings = [
    { key: "hotel_name", value: "The Royal Heritage" },
    { key: "hotel_tagline", value: "Luxury Stays, Royal Experiences" },
    { key: "hotel_gstin", value: "21GREPP9662L1Z6" },
    { key: "hotel_phone", value: "+91 78540 23335" },
    { key: "hotel_email", value: "stayroyalheritage@gmail.com" },
    {
      key: "hotel_address",
      value:
        "Plot No. 516/1749/3/10/3486, Near Royal Enfield Showroom, KIIT Road, Patia, Bhubaneswar – 751024, Odisha, India",
    },
    { key: "hotel_state", value: "Odisha" },
    { key: "hotel_state_code", value: "21" },
    { key: "checkin_time", value: "12:00" },
    { key: "checkout_time", value: "11:00" },
    { key: "invoice_prefix", value: "RH" },
    {
      key: "invoice_terms",
      value:
        "1. Check-out time is 11:00 AM.\n2. Any damages to hotel property will be charged extra.\n3. This is a computer generated invoice and does not require a physical signature.\n4. Goods once sold / services rendered cannot be taken back.",
    },
    { key: "currency", value: "INR" },
  ];
  for (const s of settings) {
    await prisma.setting.upsert({
      where: { key: s.key },
      update: {},
      create: s,
    });
  }

  const defaultPassword = process.env.INITIAL_ADMIN_PASSWORD || "TRH@2026";
  const hash = await bcrypt.hash(defaultPassword, 12);
  await prisma.user.upsert({
    where: { email: "admin@royalheritage.com" },
    update: {},
    create: {
      username: "admin",
      name: "Admin",
      email: "admin@royalheritage.com",
      passwordHash: hash,
      role: "ADMIN",
      mustChangePassword: false,
    },
  });

  globalForSeed.rhSeeded = true;
}

export async function ensureInitialSeed(): Promise<void> {
  if (globalForSeed.rhSeeded) return;
  if (!globalForSeed.rhSeedPromise) {
    globalForSeed.rhSeedPromise = runIdempotentSeed().finally(() => {
      globalForSeed.rhSeedPromise = undefined;
    });
  }
  await globalForSeed.rhSeedPromise;
}
