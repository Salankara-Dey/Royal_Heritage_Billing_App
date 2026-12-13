// Database seed script – run with: npx tsx scripts/seed.ts
// Creates initial rooms, room types, tax rates and an admin account

import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  console.log("🌱 Seeding The Royal Heritage HMS database...");

  // ── Room Types ───────────────────────────────────────────────────────────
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

  console.log("✅ Room types created:", standard.name, deluxe.name, suite.name);

  // ── 15 Rooms (3 floors × 5 rooms) ────────────────────────────────────────
  const roomsData = [
    // Floor 1
    { number: "101", floor: 1, roomTypeId: standard.id },
    { number: "102", floor: 1, roomTypeId: standard.id },
    { number: "103", floor: 1, roomTypeId: deluxe.id   },
    { number: "104", floor: 1, roomTypeId: standard.id },
    { number: "105", floor: 1, roomTypeId: deluxe.id   },
    // Floor 2
    { number: "201", floor: 2, roomTypeId: standard.id },
    { number: "202", floor: 2, roomTypeId: standard.id },
    { number: "203", floor: 2, roomTypeId: deluxe.id   },
    { number: "204", floor: 2, roomTypeId: deluxe.id   },
    { number: "205", floor: 2, roomTypeId: deluxe.id   },
    // Floor 3
    { number: "301", floor: 3, roomTypeId: suite.id    },
    { number: "302", floor: 3, roomTypeId: deluxe.id   },
    { number: "303", floor: 3, roomTypeId: deluxe.id   },
    { number: "304", floor: 3, roomTypeId: suite.id    },
    { number: "305", floor: 3, roomTypeId: suite.id    },
  ];

  for (const r of roomsData) {
    await prisma.room.upsert({
      where: { number: r.number },
      update: {},
      create: r,
    });
  }
  console.log("✅ 15 rooms seeded (101-305)");

  // ── Tax rates ─────────────────────────────────────────────────────────────
  // Delete existing and re-create (no unique index on name in TaxRate)
  await prisma.taxRate.deleteMany({});
  await prisma.taxRate.createMany({
    data: [
      { name: "Accommodation upto Rs1000/night",   cgstPercent: 0, sgstPercent: 0, igstPercent: 0, effectiveFrom: new Date("2024-04-01") },
      { name: "Accommodation Rs1001-Rs7500/night",  cgstPercent: 6, sgstPercent: 6, igstPercent: 0, effectiveFrom: new Date("2024-04-01") },
      { name: "Accommodation above Rs7500/night",   cgstPercent: 9, sgstPercent: 9, igstPercent: 0, effectiveFrom: new Date("2024-04-01") },
    ],
  });
  console.log("✅ Tax rates seeded");

  // ── Service items ─────────────────────────────────────────────────────────
  const services = [
    { name: "Extra Bed",        defaultRate: 500,  gstRatePercent: 12 },
    { name: "Laundry",          defaultRate: 100,  gstRatePercent: 18 },
    { name: "Room Service",     defaultRate: 0,    gstRatePercent: 5  },
    { name: "Minibar",          defaultRate: 0,    gstRatePercent: 18 },
    { name: "Late Checkout",    defaultRate: 500,  gstRatePercent: 12 },
    { name: "Early Checkin",    defaultRate: 500,  gstRatePercent: 12 },
    { name: "Airport Transfer", defaultRate: 800,  gstRatePercent: 5  },
    { name: "Damages",          defaultRate: 0,    gstRatePercent: 18 },
    { name: "Miscellaneous",    defaultRate: 0,    gstRatePercent: 18 },
  ];

  for (const s of services) {
    await prisma.serviceItem.upsert({
      where: { name: s.name },
      update: {},
      create: s,
    });
  }
  console.log("✅ Service items seeded");

  // ── Admin user ────────────────────────────────────────────────────────────
  const hash = await bcrypt.hash("TRH@2026", 12);

  await prisma.user.upsert({
    where: { email: "admin@royalheritage.com" },
    update: {
      username:           "admin",
      passwordHash:       hash,
      role:               "ADMIN",
      isActive:           true,
      failedLoginCount:   0,
      lockedUntil:        null,
      mustChangePassword: false,
    },
    create: {
      username:           "admin",
      name:               "Admin",
      email:              "admin@royalheritage.com",
      passwordHash:       hash,
      role:               "ADMIN",
      mustChangePassword: false,
    },
  });
  console.log("✅ Admin user seeded (username: admin / password: TRH@2026)");

  // ── Hotel settings ────────────────────────────────────────────────────────
  const settings = [
    { key: "hotel_name",        value: "The Royal Heritage" },
    { key: "hotel_tagline",     value: "Luxury Stays, Royal Experiences" },
    { key: "hotel_gstin",       value: "21GREPP9662L1Z6" },
    { key: "hotel_phone",       value: "+91 78540 23335" },
    { key: "hotel_email",       value: "stayroyalheritage@gmail.com" },
    { key: "hotel_address",     value: "Plot No. 516/1749/3/10/3486, Near Royal Enfield Showroom, KIIT Road, Patia, Bhubaneswar – 751024, Odisha, India" },
    { key: "hotel_state",       value: "Odisha" },
    { key: "hotel_state_code",  value: "21" },
    { key: "checkin_time",      value: "12:00" },
    { key: "checkout_time",     value: "11:00" },
    { key: "invoice_prefix",    value: "RH" },
    { key: "invoice_terms",     value: "1. Check-out time is 11:00 AM.\n2. Any damages to hotel property will be charged extra.\n3. This is a computer generated invoice and does not require a physical signature.\n4. Goods once sold / services rendered cannot be taken back." },
    { key: "currency",          value: "INR" },
  ];

  for (const s of settings) {
    await prisma.setting.upsert({
      where:  { key: s.key },
      update: { value: s.value },
      create: s,
    });
  }
  console.log("✅ Hotel settings seeded");

  // ── Sample inventory items ─────────────────────────────────────────────────
  const inventory = [
    { name: "Bath Towel",          category: "Linen",      unit: "pcs",     currentStock: 120, reorderLevel: 20,  costPerUnit: 150 },
    { name: "Hand Towel",          category: "Linen",      unit: "pcs",     currentStock: 100, reorderLevel: 20,  costPerUnit: 80  },
    { name: "Bed Sheet (King)",    category: "Linen",      unit: "sets",    currentStock: 60,  reorderLevel: 10,  costPerUnit: 450 },
    { name: "Pillow Cover",        category: "Linen",      unit: "pcs",     currentStock: 80,  reorderLevel: 15,  costPerUnit: 120 },
    { name: "Shampoo (30ml)",      category: "Toiletries", unit: "pcs",     currentStock: 8,   reorderLevel: 30,  costPerUnit: 15  },
    { name: "Conditioner (30ml)",  category: "Toiletries", unit: "pcs",     currentStock: 5,   reorderLevel: 30,  costPerUnit: 15  },
    { name: "Body Wash (30ml)",    category: "Toiletries", unit: "pcs",     currentStock: 50,  reorderLevel: 30,  costPerUnit: 18  },
    { name: "Toilet Paper Roll",   category: "Toiletries", unit: "rolls",   currentStock: 12,  reorderLevel: 50,  costPerUnit: 25  },
    { name: "Mineral Water 500ml", category: "Minibar",    unit: "bottles", currentStock: 45,  reorderLevel: 30,  costPerUnit: 10  },
    { name: "Toilet Cleaner 1L",   category: "Cleaning",   unit: "bottles", currentStock: 12,  reorderLevel: 10,  costPerUnit: 80  },
    { name: "Floor Cleaner 1L",    category: "Cleaning",   unit: "bottles", currentStock: 8,   reorderLevel: 10,  costPerUnit: 60  },
    { name: "Dustbin Bags",        category: "Cleaning",   unit: "packs",   currentStock: 20,  reorderLevel: 10,  costPerUnit: 45  },
  ];

  for (const item of inventory) {
    await prisma.inventoryItem.upsert({
      where:  { name: item.name },
      update: {},
      create: item,
    });
  }
  console.log("✅ Inventory items seeded");

  console.log("\n🎉 Seed complete. The Royal Heritage HMS is ready!");
}

main()
  .catch((e) => {
    console.error("❌ Seed failed:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
