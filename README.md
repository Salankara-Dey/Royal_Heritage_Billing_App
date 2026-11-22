# The Royal Heritage – Hotel Management System

A full-stack Next.js 15 hotel management system for a 15-room, 3-floor boutique hotel in Bhubaneswar, Odisha.

## ✨ Features

| Module | Features |
|---|---|
| **Dashboard** | Real-time KPIs (ADR, RevPAR, occupancy), floor map, revenue & occupancy charts, pending payments, housekeeping status, low-stock alerts, audit activity |
| **Rooms** | 15 rooms (101–305), floor map, status workflow, block for maintenance, type/tariff management |
| **Reservations** | Create, modify, cancel bookings; availability calendar; double-booking guard; booking reference (RH format) |
| **Guests** | Registration with ID upload (encrypted), returning-guest lookup, foreign-guest Form C data, GSTIN validation, consent tracking |
| **Billing** | GST-compliant tax invoices (CGST+SGST), PDF generation matching Royal Heritage design, credit notes, split payments (Cash/UPI/Card), immutable invoice history |
| **Housekeeping** | Dirty → Cleaning → Ready workflow, maintenance issue log, floor-wise task board |
| **Inventory** | Consumables (linen, toiletries, minibar, cleaning), low-stock alerts, vendor management, purchase recording |
| **Reports** | Occupancy, revenue, arrivals/departures, guest register, GST summary, payment collection, outstanding balances, inventory valuation — PDF/Excel/CSV export |
| **Settings** | Hotel profile, room types & tariffs, tax rates (with effective dates), invoice numbering, staff accounts, MFA |

## 🛡️ Security

- **Argon2id** password hashing
- **TOTP/MFA** mandatory for Admin & Manager
- Account lockout after failed attempts + rate limiting
- **Role-based access** enforced server-side (5 roles: Admin, Manager, Front Desk, Housekeeping, Accountant)
- **HTTP-only, SameSite, Secure** session cookies + short-lived access tokens
- Hardened headers: CSP, HSTS, X-Frame-Options, X-Content-Type-Options
- Guest ID images stored in **private encrypted object storage** with signed URLs
- Parameterised queries via Prisma (no SQL injection)
- Append-only **audit log** for all sensitive actions
- DPDP Act 2023 compliance: consent at registration, data minimisation, Aadhaar masking

## 🏗️ Tech Stack

| Layer | Technology |
|---|---|
| Framework | Next.js 15 (App Router, Server Components) |
| Language | TypeScript 5.7 (strict) |
| Database | PostgreSQL via Prisma ORM |
| Styling | Tailwind CSS + Radix UI primitives |
| Charts | Recharts |
| Auth | NextAuth v5 + jose JWTs |
| PDF | Puppeteer / jsPDF (server-side) |
| Email | Nodemailer |
| Validation | Zod |
| State | Zustand |
| Testing | Vitest + Playwright (TODO) |

## 🚀 Getting Started

### Prerequisites
- Node.js 20+
- PostgreSQL 15+
- pnpm

### Setup

```bash
# 1. Clone and install
cd royal-heritage-hms
pnpm install

# 2. Configure environment
cp .env.example .env.local
# Edit .env.local with your DB URL, secrets, SMTP, etc.

# 3. Set up the database
pnpm db:generate
pnpm db:push
pnpm db:seed

# 4. Start development server
pnpm dev
```

Open [http://localhost:3000](http://localhost:3000)

Default admin credentials after seed: `admin@royalheritage.com` / `ChangeMe@2026!`
**⚠️ Change the password immediately on first login.**

### Environment Variables

See [`.env.example`](.env.example) for all required and optional variables.

## 📁 Project Structure

```
src/
├── app/
│   ├── (auth)/login/          # Login page (gold-on-black branding)
│   ├── (dashboard)/           # Protected dashboard routes
│   │   ├── page.tsx           # Dashboard home (KPIs + floor map)
│   │   ├── rooms/             # Room management
│   │   ├── reservations/      # Bookings
│   │   ├── guests/            # Guest register
│   │   ├── billing/           # Invoices & payments
│   │   ├── housekeeping/      # Cleaning & maintenance
│   │   ├── inventory/         # Stock management
│   │   ├── reports/           # All report types
│   │   └── settings/          # Hotel configuration
│   └── api/                   # REST API routes
├── components/
│   ├── dashboard/             # KPI cards, charts, activity feed
│   ├── rooms/                 # Floor map, rooms grid, filters
│   ├── billing/               # Invoice PDF template
│   ├── guests/                # Registration form
│   └── shared/                # Sidebar, TopBar
├── lib/
│   ├── auth/                  # Session, TOTP helpers
│   ├── db/                    # Prisma client singleton
│   ├── pdf/                   # Invoice PDF generator
│   ├── utils/                 # GST engine, cn(), formatters
│   └── validators/            # Zod schemas
├── types/                     # Shared TypeScript types
└── store/                     # Zustand stores
prisma/
└── schema.prisma              # Full database schema
scripts/
└── seed.ts                    # Initial data seed
```

## 🧾 Invoice Specification

Invoices follow the Royal Heritage tax invoice design:

- **Number format:** `RH/YYYY-YY/NNNN` (sequential per financial year, never reused)
- **GST:** CGST + SGST for intra-state (Odisha); IGST switch for inter-state
- **Layout:** Logo · Hotel details · Guest & stay details · Line items · GST breakup · Grand total · Amount in words · Payment details · T&Cs
- **PDF:** Server-rendered, shareable via WhatsApp/email, printable

## 🗺️ Room Layout

```
Floor 3: 301 (Suite) · 302 (Deluxe) · 303 (Deluxe) · 304 (Suite) · 305 (Suite)
Floor 2: 201 (Std)   · 202 (Std)    · 203 (Deluxe)  · 204 (Deluxe) · 205 (Deluxe)
Floor 1: 101 (Std)   · 102 (Std)    · 103 (Deluxe)  · 104 (Std)    · 105 (Deluxe)
```

## 📋 Implementation Phases

| Phase | Focus | Timeline |
|---|---|---|
| 0 · Discovery | Confirm stack, archive old data, finalise tariffs | Week 1 |
| 1 · Foundation | Auth, MFA, roles, audit log, room master, floor map | Weeks 2–3 |
| 2 · Reservations | Calendar, availability, bookings, status workflow | Weeks 4–5 |
| 3 · Registration | Guest form, ID upload (encrypted), check-in/out | Weeks 6–7 |
| 4 · Billing | GST engine, invoice PDF, payments, credit notes | Weeks 8–9 |
| 5 · Dashboard & Ops | KPIs, housekeeping board, inventory, reports | Weeks 10–11 |
| 6 · Security hardening | Pen-review, backup drill, load check | Week 11–12 |
| 7 · UAT & Go-live | Staff training, parallel run, cut-over | Week 12 |

## ⚠️ Legal Notes

- GST rates must be verified with your CA before go-live
- Do **not** store full Aadhaar numbers; keep only last 4 digits (UIDAI guidelines)
- Follow DPDP Act 2023 for guest data retention and consent
- Form C (foreign guest registration) data is generated; submission stays manual until further notice

---

*The Royal Heritage · Plot No. 516/1749/3/10/3486, KIIT Road, Patia, Bhubaneswar · GSTIN 21GREPP9662L1Z6*
