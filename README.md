# ThikKoro (ঠিককরো)

Two-sided freelance marketplace for home & office appliance repair in Bangladesh (**100% Cash-on-Service + Lead-Credit** model).

Built as a **Portfolio-Grade Demo** using **Hexagonal / Ports & Adapters Architecture**: runs immediately with zero cost in `demo` mode (JSON-backed in-memory store, mock bKash, mock SMS OTP, local file storage), and switches cleanly to **Supabase PostgreSQL (Prisma 6)**, **bKash**, **SSL Wireless SMS**, and **Cloudinary** via `.env` before client handover.

---

## Architecture Overview

```text
ThikKoro/
├── apps/
│   ├── api/                 # Express 5 + TypeScript + Zod + Prisma 6
│   │   ├── prisma/          # Supabase PostgreSQL schema, SQL CHECK constraints & seed
│   │   ├── src/
│   │   │   ├── config/      # Zod env switchboard (fail-fast in production), logger, db singleton
│   │   │   ├── domain/      # Pure entities, enums & DTOs (zero framework coupling)
│   │   │   ├── repositories/# IDataStore contract -> MemoryDataStore (mutex-locked) | PrismaDataStore (FOR UPDATE)
│   │   │   ├── providers/   # Payment (Mock/bKash) · SMS (Mock/SSL Wireless) · Storage (Local/Cloudinary)
│   │   │   ├── middlewares/ # Request ID, Zod validate, JWT auth/RBAC, Multer upload limits, rate limiter, error handler
│   │   │   └── modules/     # auth · jobs · technicians · wallet · reviews · admin · meta
│   │   └── tests/           # Core invariants test suite (masking, race-condition cap=3, idempotency, RBAC, E2E)
│   └── web/                 # Next.js 15 (App Router) + Tailwind CSS 4 + Lucide + Leaflet Map
│       └── src/app/         # / · /login · /technicians · /customer · /technician · /admin
├── task.md                  # Live build tracker
└── thikkoro-agent-friendly-project-blueprint.md
```

---

## Quick Start (Zero-Cost Demo Mode)

No `.env` file or external database is required to run locally:

```bash
npm install
npm run dev
```

- **Frontend:** http://localhost:3000
- **API:** http://localhost:5000 (Health: `/health`, Ready: `/ready`)
- **Demo OTP:** `123456`
- **Demo Role Switcher:** Top-right navbar pill lets you switch instantly between:
  - **Customer** (`Farhana Akter`)
  - **Verified Technician** (`Md. Rakibul Islam`, `৳320` Lead Credits)
  - **Pending NID Technician** (`Ariful Islam`, tests verification gate)
  - **Admin** (`Tahmidul Haque`, NID approval queue + category pricing + ledger)

---

## Verification Commands

```bash
npm run db:validate   # Validate Prisma 6 schema
npm run db:generate   # Generate Prisma client
npm run typecheck     # Type-check both apps/api and apps/web
npm run test:api      # Run API invariants & race-condition test suite
npm run build         # Production build for both apps
```

---

## Production Handover Guide (Supabase + Live Services)

1. Copy `apps/api/.env.example` → `apps/api/.env` and `apps/web/.env.example` → `apps/web/.env.local`.
2. Switch flags in `apps/api/.env`:
   ```env
   APP_MODE="production"
   NODE_ENV="production"
   JWT_SECRET="<strong-32+-char-random-secret>"
   DB_PROVIDER="postgres"
   DATABASE_URL="postgresql://...pooler.supabase.com:6543/postgres?pgbouncer=true"
   DIRECT_URL="postgresql://...supabase.com:5432/postgres"
   PAYMENT_PROVIDER="bkash"
   SMS_PROVIDER="sslwireless"
   STORAGE_PROVIDER="cloudinary"
   ```
3. Push schema, apply DB integrity CHECK constraints, and seed:
   ```bash
   npm run db:migrate
   # Run apps/api/prisma/sql/constraints.sql in Supabase SQL Editor
   npm run db:seed
   ```
4. Build & deploy `apps/web` to Vercel and `apps/api` to Render / Koyeb / Railway.

> **Security Note:** When `APP_MODE="production"`, `/api/auth/demo-login` is strictly blocked with `403`, weak JWT secrets refuse to boot, and `DB_PROVIDER="memory"` is rejected at startup.
