<p align="center">
  <img src="apps/web/public/images/logo/logo-web.png" alt="ThikKoro (ঠিককরো) Logo" width="240" />
</p>

<h1 align="center">ThikKoro (ঠিককরো)</h1>

<p align="center">
  <strong>Two-sided appliance repair marketplace for Bangladesh — built on a 100% Cash-on-Service + Lead-Credit model.</strong>
</p>

<p align="center">
  <a href="https://thikkoro.vercel.app"><img src="https://img.shields.io/badge/Live_Demo-thikkoro.vercel.app-0D4F4F?style=for-the-badge&logo=vercel&logoColor=white" alt="Live Demo" /></a>
  <a href="https://thikkoro-api.vercel.app/health"><img src="https://img.shields.io/badge/API-thikkoro--api.vercel.app-10B981?style=for-the-badge&logo=express&logoColor=white" alt="API Health" /></a>
  <img src="https://img.shields.io/badge/Next.js-15-000000?style=for-the-badge&logo=nextdotjs&logoColor=white" alt="Next.js 15" />
  <img src="https://img.shields.io/badge/TypeScript-Strict-3178C6?style=for-the-badge&logo=typescript&logoColor=white" alt="TypeScript" />
  <img src="https://img.shields.io/badge/Prisma_6-Supabase_Ready-2D3748?style=for-the-badge&logo=prisma&logoColor=white" alt="Prisma 6" />
  <img src="https://img.shields.io/badge/Tests-7%2F7_Passing-F59E0B?style=for-the-badge" alt="Tests Passing" />
</p>

<p align="center">
  <a href="https://thikkoro.vercel.app"><strong>Explore Live App »</strong></a> ·
  <a href="https://thikkoro-api.vercel.app/health">API Health</a> ·
  <a href="#quick-start-zero-cost-demo">Quick Start</a> ·
  <a href="#production-handover-guide">Handover Guide</a>
</p>

---

## About

In Bangladesh, the home and office appliance repair market (AC, Refrigerator, Washing Machine, IPS/UPS, Printer, CCTV, Water Purifier, Generator) is heavily fragmented. Managed agencies charge steep commissions (20–30%) and restrict user choice, while local mechanics lack verification, accountability, or transparent discovery.

**ThikKoro (ঠিককরো)** bridges both sides through a **need-based, open marketplace**:

- **Problem-First Posting:** Customers post faults with photos or a **15-second Bangla voice note**, helping technicians diagnose and carry the right spare parts on the first visit.
- **100% Cash-on-Service:** Customers pay zero upfront fees to the platform and settle the full service charge directly in cash on-site.
- **Anti-Bypass Lead-Credit Model:** Customer phone numbers and exact street addresses stay **masked** on public feeds. Verified technicians spend prepaid **Lead Credits** to unlock leads, capped strictly at **`maxUnlocks = 3`** per job to prevent customer spam.
- **Zero-Cost Demo First, Production Ready:** Engineered with a **Hexagonal / Ports & Adapters** architecture so the entire platform runs out-of-the-box with zero external dependencies, and swaps cleanly to **Supabase PostgreSQL**, **bKash**, **SSL Wireless SMS**, and **Cloudinary** via `.env`.

---

## Live Deployments

| Surface | URL | Mode |
| :--- | :--- | :--- |
| **Web Application** | https://thikkoro.vercel.app | Next.js 15 App Router (Vercel Production) |
| **Backend REST API** | https://thikkoro-api.vercel.app | Express 5 Serverless (Vercel Production) |
| **Health Probe** | https://thikkoro-api.vercel.app/health | Live status & active mode check |
| **Bootstrap Metadata** | https://thikkoro-api.vercel.app/api/meta/bootstrap | Categories, Dhaka areas & provider flags |

> **Demo Note:** The live API currently runs in `APP_MODE="demo"` with an in-memory/JSON store seeded automatically on cold start. Plug in Supabase + live provider keys before production handover to persist data permanently.

---

## Key Features

### Customer Experience (`/customer`, `/technicians`)
- **Visual Problem Posting:** Cute cartoon category picker, description, photo uploads (up to 4 with live previews & lightbox zoom), and built-in **15s Bangla voice recorder** (`MediaRecorder` API + audio upload fallback).
- **Real-Time Job Tracker:** Visual 3-step progress bar (`Posted → Assigned → Completed`), status filter pills, visual slot scarcity dots (`●●○`), cancellation modal, and post-job star rating & review.
- **Verified Experts Directory:** Compact Airbnb-style toolbar with live keyword search, Dhaka area filter, cartoon category chips, sort controls (`Top rated`, `Most jobs`, `Lowest fee`, `Most experience`), and profile modals with transparent service catalogs.

### Technician Experience (`/technician`)
- **Privacy-Masked Job Feed:** Filterable nearby open jobs with audio voice-note playback, photo badges, slot indicators, and 1-click atomic contact unlock.
- **Lead-Credit Wallet & Ledger:** Instant balance tracking, **Mock bKash Top-Up** (idempotent via `idempotencyKey`), and an immutable `CreditTransaction` ledger.
- **Service Catalog CRUD:** Create, edit, pause/activate, or delete custom services and base visit fees.
- **KYC Verification Flow:** Submit NID front/back + live profile selfie with instant upload previews. Only the approved **selfie (`avatarUrl`)** is exposed publicly; NID details remain strictly private to Admins.

### Admin Operations Console (`/admin`)
- **Live KPI Dashboard:** Users, verified technicians, pending NID reviews, open/completed jobs, total unlocks, and credits sold/spent.
- **NID Verification Queue:** Side-by-side document review with click-to-zoom lightbox, Approve action, and Reject modal with custom reason.
- **Dynamic Category Pricing:** Configure category-wise `unlockCost` and `maxUnlocks` directly from the UI.
- **Platform Credit Ledger:** Searchable, filterable transaction history across all technicians and payment providers.

### Brand & UX Highlights
- **Bilingual (`BN` ↔ `EN`) Toggle:** Instant persisted switching across Navbar, Mobile Bottom Nav, Hero, Categories, Live Jobs, Directory, Dashboards, Admin Console, and Footer.
- **Interactive Mascot Hero:** Transparent-alpha chibi **ThikKoro Buddy** portrait with pointer parallax, tap-to-hop physics, illustrated SVG thought cloud, and 10 bilingual conversational quips.
- **Interactive Dhaka Coverage Map:** Zero-key OpenStreetMap + Leaflet map styled with soft pastel tinting, interactive area pills ↔ smooth `flyTo` zoom, and live per-area pro/job counts.

---

## Architecture

```mermaid
flowchart LR
    Web["apps/web<br/>Next.js 15 · Tailwind v4"] -->|REST / JWT| API["apps/api<br/>Express 5 · Zod"]
    API --> Repos["IDataStore<br/>Repository / Unit of Work"]
    API --> Providers["Pluggable Adapters"]
    Repos -->|DB_PROVIDER=memory| Mem["MemoryDataStore<br/>JSON + KeyedMutex"]
    Repos -->|DB_PROVIDER=postgres| PG["PrismaDataStore<br/>Supabase + FOR UPDATE"]
    Providers --> Pay["IPaymentProvider<br/>Mock | bKash"]
    Providers --> SMS["ISmsProvider<br/>Mock | SSL Wireless"]
    Providers --> Store["IStorageProvider<br/>Local | Cloudinary"]
```

### Repository Structure

```text
ThikKoro/
├── apps/
│   ├── api/                        # Express 5 + TypeScript + Zod + Prisma 6
│   │   ├── api/index.ts            # Vercel serverless entrypoint
│   │   ├── prisma/
│   │   │   ├── schema.prisma       # 9-model PostgreSQL schema (Supabase pooled + direct)
│   │   │   ├── seed.ts             # Idempotent seed script
│   │   │   └── sql/constraints.sql # DB-level CHECK constraints (balance >= 0, rating 1..5)
│   │   ├── src/
│   │   │   ├── config/             # Zod env switchboard (fail-fast in production), logger, Prisma singleton
│   │   │   ├── domain/             # Pure entities, enums & view DTOs
│   │   │   ├── repositories/       # IDataStore contract + Memory (mutex) + Prisma (FOR UPDATE)
│   │   │   ├── providers/          # Payment, SMS & Storage interfaces + mock/prod adapters
│   │   │   ├── middlewares/        # Request ID, Zod validation, JWT/RBAC, Multer 2 upload, rate limit
│   │   │   ├── modules/            # auth · jobs · technicians · wallet · reviews · admin · meta
│   │   │   ├── app.ts              # Express app factory
│   │   │   └── server.ts           # Standalone server with graceful shutdown
│   │   └── tests/api.test.ts       # Invariant tests (masking, concurrency, idempotency, E2E)
│   └── web/                        # Next.js 15 App Router + Tailwind CSS 4
│       ├── public/images/          # Mascot, official logo, 12 cute cartoons & 4 technician portraits
│       └── src/
│           ├── app/                # / · /login · /technicians · /customer · /technician · /admin
│           ├── components/         # MascotHero, LiveJobsSection, TopTechniciansSection, DhakaCoverageSection, FaqSection, layout & ui
│           └── lib/                # Typed API client, domain types & helpers
├── task.md                         # Build progress tracker
└── thikkoro-agent-friendly-project-blueprint.md
```

---

## Tech Stack

| Layer | Technologies |
| :--- | :--- |
| **Frontend** | Next.js 15 (App Router), React 19, TypeScript, Tailwind CSS 4, Lucide Icons, Leaflet + OpenStreetMap |
| **Backend** | Node.js, Express 5, TypeScript, Zod, JWT, Multer 2, Helmet, CORS |
| **Database & ORM** | PostgreSQL (Supabase-ready), Prisma 6 (`url` + `directUrl`), SQL `CHECK` constraints |
| **Architecture** | npm Workspaces Monorepo, Hexagonal / Ports & Adapters, Atomic Row-Locking (`FOR UPDATE`) |
| **Typography & Theme** | `Plus Jakarta Sans` + `Hind Siliguri` · Deep Trust Teal (`#0D4F4F`), Soft Mint (`#E6F4F1`), Warm Amber (`#F59E0B`) |
| **Hosting** | Vercel (Frontend & Serverless API) |

---

## Quick Start (Zero-Cost Demo)

No `.env` file, database, or third-party account is required to run locally:

```bash
git clone https://github.com/Tafsirchy/ThikKoro.git
cd ThikKoro
npm install
npm run dev
```

- **Frontend:** http://localhost:3000
- **Backend API:** http://localhost:5000 (Health: `/health`)
- **Demo OTP Code:** `123456`

### Seeded Demo Personas

Use the navbar **Demo Role Switcher** (available when `APP_MODE="demo"`) or `/login` quick-access cards:

| Role | Name | Phone | Highlights |
| :--- | :--- | :--- | :--- |
| **Customer** | Farhana Akter | `01711111111` | Uttara · Post issues, voice notes, assign & review |
| **Technician (Verified)** | Md. Rakibul Islam | `01744444441` | `৳320` Lead Credits · Unlock leads & mock bKash top-up |
| **Technician (Pending NID)** | Ariful Islam | `01744444445` | Tests verification gate blocking unverified unlocks |
| **Admin** | Tahmidul Haque | `01700000001` | Approve/reject NID queue, set category pricing & inspect ledger |

---

## Key Engineering Guarantees

- **Concurrency-Safe Lead Unlocks:** `POST /api/jobs/:id/unlock` executes inside an atomic transaction (`SELECT ... FOR UPDATE` on PostgreSQL; deterministic `KeyedMutex` in demo memory store) with conditional balance decrement (`balance >= unlockCost`) so parallel requests can never exceed `maxUnlocks` or create negative balances.
- **Idempotent Wallet Top-Ups:** Repeated requests with the same `idempotencyKey` or `trxId` return the existing ledger record without double-crediting.
- **Strict Contact Privacy:** `contactPhone` and `exactAddress` are masked in API responses unless the requester is the job owner, an Admin, or a technician who unlocked the job. `nidNumber`, `nidFrontUrl`, and `nidBackUrl` are never exposed on public endpoints.
- **Production Fail-Fast Config:** When `APP_MODE="production"`, startup refuses weak JWT secrets or `DB_PROVIDER="memory"`, and `/api/auth/demo-login` is blocked with `403`.

---

## Verification Commands

```bash
npm run db:validate   # Validate Prisma 6 schema
npm run db:generate   # Generate Prisma Client
npm run typecheck     # Type-check both apps/api and apps/web
npm run test:api      # Run 7 invariant & concurrency tests
npm run build         # Build API and Next.js production bundles
```

---

## Production Handover Guide

1. Copy `apps/api/.env.example` → `apps/api/.env` and `apps/web/.env.example` → `apps/web/.env.local`.
2. Configure production environment variables (in Vercel Project Settings or your host):

```env
APP_MODE="production"
NODE_ENV="production"
JWT_SECRET="<strong-32+-char-random-secret>"
CORS_ORIGINS="https://your-frontend-domain.com"

DB_PROVIDER="postgres"
DATABASE_URL="postgresql://...pooler.supabase.com:6543/postgres?pgbouncer=true"
DIRECT_URL="postgresql://...supabase.com:5432/postgres"

PAYMENT_PROVIDER="bkash"
SMS_PROVIDER="sslwireless"
STORAGE_PROVIDER="cloudinary"
```

3. Apply migrations, integrity constraints, and seed data:

```bash
npm run db:migrate
# Execute apps/api/prisma/sql/constraints.sql in Supabase SQL Editor
npm run db:seed
```

4. Wire live merchant credentials into `BkashPaymentProvider` and `CloudinaryStorageProvider` (`SslSmsProvider` already includes the SSL Wireless REST call).

---

## Handover Roadmap

- [x] Full-stack monorepo with Hexagonal / Ports & Adapters architecture
- [x] Concurrency-safe Lead-Credit unlock engine + immutable ledger + idempotent top-ups
- [x] Bilingual (`BN` ↔ `EN`) UI across all 6 routes with bespoke mascot & cartoon asset system
- [x] Verified selfie → public `avatarUrl` lifecycle (NID stays private)
- [x] Deployed live on Vercel (`thikkoro.vercel.app` & `thikkoro-api.vercel.app`)
- [ ] Connect persistent Supabase PostgreSQL database & run migrations/constraints
- [ ] Wire live bKash tokenized checkout & Cloudinary upload adapters
- [ ] Connect GitHub Login Connection in Vercel for automatic CI deploys on push

---

## License

Built by [Tafsirchy](https://github.com/Tafsirchy) · Portfolio-grade production blueprint for the Bangladesh service marketplace ecosystem.
