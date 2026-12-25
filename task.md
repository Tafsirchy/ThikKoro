# ThikKoro (ঠিককরো) — Task Progress Tracker

> **Stack Locked:** `npm workspaces` monorepo · Express 5 + TypeScript + Zod + Prisma 6 (`apps/api`) · Next.js 15 App Router + Tailwind CSS 4 (`apps/web`) · Supabase PostgreSQL ready (`DB_PROVIDER="postgres"`) + JSON-backed demo fallback (`DB_PROVIDER="memory"`).
> **Architecture:** Hexagonal / Ports & Adapters (zero coupling between domain/service layer and external providers or DB engine).
> **Source of Truth:** [thikkoro-agent-friendly-project-blueprint.md](./thikkoro-agent-friendly-project-blueprint.md)

---

## Phase 0: Plan Lock & Decisions
- [x] Analyze project blueprint thoroughly
- [x] Lock stack: Supabase PostgreSQL, Express + TypeScript, `npm workspaces`
- [x] Resolve 6 blueprint gaps in schema & architecture plan
- [x] Adopt demo/mock/fallback-first strategy (live credentials plugged in before handover)

---

## Phase 1: Monorepo, Backend Foundation & Prisma Schema
- [x] Initialize root `package.json` with `npm workspaces` (`apps/*`) and `.gitignore`
- [x] Scaffold `apps/api` (Express 5, TypeScript, Zod, Prisma 6, tsx, cors, helmet, jsonwebtoken, multer)
- [x] Create `apps/api/src/config/env.ts` (Zod-validated environment switchboard with production fail-fast guards)
- [x] Create `apps/api/.env.example` (Supabase pooler + direct URL, `APP_MODE="demo"`, provider flags, production placeholders)
- [x] Write `apps/api/prisma/schema.prisma` with all 9 models + gap fixes (`ServiceCategory`, `Job.assignedTechnicianId`, `nidFrontUrl`/`nidBackUrl`/`selfieUrl`, `reviewCount`, `idempotencyKey`)
- [x] Add SQL integrity CHECK constraints file (`apps/api/prisma/sql/constraints.sql`)
- [x] Create canonical `apps/api/src/shared/seed-data.ts` & idempotent `apps/api/prisma/seed.ts` (8 categories, 1 Admin, 3 Customers, 5 Technicians, 7 Service Catalog items, 10 Jobs, Wallets, Ledger, Reviews)
- [x] Verify `prisma validate` & `prisma generate`
- [ ] Run initial Prisma migration & seed against live Supabase *(deferred until handover credentials are added)*

---

## Phase 2: Pluggable Providers, Persistence Adapters & Auth
- [x] Create `IDataStore` repository/unit-of-work contract (`src/repositories/interfaces.ts`)
- [x] Create `MemoryDataStore` (JSON-persisted demo store with per-resource `KeyedMutex` matching PostgreSQL row locks)
- [x] Create `PrismaDataStore` (Supabase PostgreSQL adapter using `prisma.$transaction` + `SELECT ... FOR UPDATE`)
- [x] Create `IPaymentProvider` (`MockPaymentProvider` + `BkashPaymentProvider` stub + factory)
- [x] Create `ISmsProvider` (`MockSmsProvider` + `SslSmsProvider` stub + factory)
- [x] Create `IStorageProvider` (`LocalStorageProvider` + `CloudinaryStorageProvider` stub + factory)
- [x] Create middlewares: `requestId`, `validate` (Zod), `requireAuth`/`optionalAuth`/`requireRole`, `upload` (MIME & size caps), `rateLimit`, `errorHandler`
- [x] Build `auth` module (`request-otp`, `verify-otp`, `demo-login` guarded for demo mode only, `me`)

---

## Phase 3: Core Marketplace, Wallet & Admin APIs
- [x] Build `meta` module (`/api/meta/bootstrap`, `/categories`, `/areas`)
- [x] Build `jobs` module (`POST`, `GET` with strict contact masking, `GET /:id`, `POST /:id/unlock` atomic locked transaction, `PATCH /:id/status`)
- [x] Build `technicians` module (public directory, profile detail, service catalog CRUD, NID/selfie verification submission)
- [x] Build `wallet` module (`GET /api/wallet`, idempotent `POST /api/wallet/topup`)
- [x] Build `reviews` module (`POST /api/reviews` with atomic `ratingAvg`/`reviewCount` recomputation)
- [x] Build `admin` module (`stats`, `pending` NID queue, `verify` approve/reject, category pricing editor, platform ledger)
- [x] Build & pass automated API invariant test suite (`7/7` passing: masking, 4-way concurrent unlock cap=3, duplicate/insufficient/unverified blocks, idempotent top-up, E2E flow, Admin RBAC)

---

## Phase 4: Frontend (`apps/web` — Next.js 15 App Router)
- [x] Scaffold Next.js 15 + TypeScript + Tailwind CSS 4 + `lucide-react`
- [x] Configure brand theme tokens (`#0D4F4F` Teal, `#F59E0B` Amber, `#F8FAFC` Slate, `#10B981`, `#EF4444`) & fonts (`Plus Jakarta Sans` + `Hind Siliguri`)
- [x] Build locked `ThikKoroLogo` SVG wordmark (checkmark on `i` + wrench accent `K`)
- [x] Build typed API client, `AppProviders` (auth/bootstrap/toasts), `Navbar`, `Footer`, floating **`DemoRoleSwitcher`**
- [x] Build `VoiceRecorder` (15s `MediaRecorder` + audio file fallback) & `DhakaAreaMap` (Leaflet + OpenStreetMap)
- [x] Build Public Landing Page (`/`) with live masked job feed & Dhaka coverage map
- [x] Build Login Page (`/login`) with OTP + 1-click Demo Persona cards
- [x] Build Public Technician Directory (`/technicians`) with Area/Category filters & detail modal
- [x] Build Customer Dashboard (`/customer`) — Post Issue, Voice Note, My Jobs, Assign, Complete, Review
- [x] Build Technician Dashboard (`/technician`) — Nearby Job Feed, 1-Click Unlock modal, Unlocked Leads, Wallet + Mock bKash Top-Up, My Services CRUD, NID Verification
- [x] Build Admin Panel (`/admin`) — Stats KPIs, NID Verification Queue, Category Pricing editor, Credit Transactions Ledger

---

## Phase 5: Verification & Handover Readiness
- [x] `prisma validate` & `prisma generate` passed
- [x] `@thikkoro/api` typecheck, build, and `7/7` tests passed
- [x] `@thikkoro/web` typecheck and `next build` (all 9 routes) passed
- [x] Write `README.md` with Zero-Cost Demo Quick Start & Supabase/Production Handover Guide
- [x] Redesign Hero section with true transparent-BG PNG chibi mascot (`thikkoro-mascot.png`, edge-decontaminated cutout), elevated illustrated thought cloud SVG, 10 BN/EN conversational auto-pop quips, synced shadow, pointer parallax, tap-to-hop, and center-aligned text
- [x] Replace landing page icons across Service Categories (8 appliances), How It Works (3 steps), and Technician CTA Banner (toolbox) with 12 bespoke transparent cute cartoon PNGs (`public/images/cartoons/`) + full BN/EN localization
- [x] Redesign Live Open Jobs section (`LiveJobsSection.tsx`) to match cartoon vibe: Soft Mint band, cute appliance avatars, interactive filter pills, compact photo/voice badges, masked privacy bar, visual slot dots, and rounded-full Amber CTAs
- [x] Add `TopTechniciansSection.tsx` (real `/api/technicians` centered cute emblem cards with `step-done.png` verified shield & proper-case cartoon skill chips) and `FaqSection.tsx` (peeking mascot buddy + 5 BN/EN accessible accordions) to home page
- [x] Integrate official user-uploaded `logo.png` (optimized transparent `logo-web.png`, 47 KB) into `Logo.tsx` (Navbar + inverted Footer pill) and generate `icon.png`, `apple-icon.png`, and `favicon.ico` from `favicon.jpeg`
- [x] Redesign `Footer.tsx`: rounded-t arched top edge, full BN/EN localization, Popular Services column, clickable Dhaka area pills, official logo pill, and cute ThikKoro Buddy sign-off badge
- [x] Fix duplicate Next.js dev servers (`:3000`/`:3001` `.next` collision causing `ChunkLoadError`); running single clean server on `http://localhost:3000`
- [x] Redesign `/login` page following cute Home Page vibe (cleaner Soft Mint split, floating mascot with live BN/EN bubble, segmented role pill, rounded-full Amber CTA, clean 2×2 demo quick-access grid)
- [x] Redesign `/technicians` directory following cute Home Page vibe (Soft Mint centered header + shield, Airbnb-style filter pill, cute mini cartoon category chips, centered emblem cards, clean modal, mascot empty state)
- [x] Wire full Technician Verification Selfie lifecycle (`POST /api/technicians/verify` `selfieUrl` → `TechnicianPublicDTO.avatarUrl` & `UnlockedTechnicianSummary.avatarUrl` → `TechAvatar.tsx` across `/`, `/technicians`, Profile Modal, and `/customer`), keeping NID docs private; added live selfie preview + 4 bespoke smiling technician portraits (`public/images/technicians/`)
- [x] Fix Navbar double-active highlight bug (`/technicians` vs `/technician`) and update action-driven labels (`Home · Experts · Post Issue · Job Feed · Admin` / `হোম · টেকনিশিয়ান · সমস্যা পোস্ট · কাজের তালিকা · অ্যাডমিন`) + icon-only Logout button
- [x] Upgrade `/customer` (cute mascot gate, Soft Mint header + status pills, visual cartoon category picker, live photo previews with remove, 3-step job progress bar, visual slot dots, `TechAvatar` unlocked pros, full BN/EN) and `/technicians` (compact above-the-fold toolbar, live keyword search, sort dropdown, direct post-issue conversion CTA in profile modal)
- [x] Upgrade `/technician` (compact toolbar with `TechAvatar` + balance pill, keyword search + cartoon category chips, uniform rounded-3xl job cards with visual slot dots & masked privacy bar, unlocked call cards, wallet card + ledger, cartoon service catalog CRUD/edit/pause, NID + live selfie/front/back previews, full BN/EN)
- [x] Upgrade `/admin` (compact Soft Mint toolbar + pill tabs with live pending badge, crisp KPI cards, NID verification queue with `TechAvatar` + doc lightbox + custom reject reason modal, cartoon category pricing + `maxUnlocks` editor, searchable/filterable credit ledger, full BN/EN)
- [x] Upgrade Dhaka Coverage Map (`DhakaCoverageSection.tsx` + `DhakaAreaMap.tsx`): soft pastel-tinted zero-key OSM map tiles, interactive area pills ↔ smooth map `flyTo` & marker selection, live per-area technician/job count card, direct post-issue deep link, cute cartoon accents, full BN/EN
- [x] Fix Leaflet map z-index overlap over sticky `Navbar` (`relative z-0 isolate` + `z-[60]`)
- [x] Add `JobPhotoStrip` thumbnails & click-to-zoom lightbox on `/`, `/customer`, `/technician`
- [x] Add Customer Job Cancel button & confirmation modal (`CANCELLED` status flow)
- [x] Add Technician Service Edit modal & Active/Paused toggle (`PATCH /api/technicians/services/:serviceId`)
- [x] Add Mobile Bottom Navigation bar (`MobileBottomNav.tsx`) with safe footer/toast spacing
- [x] Add persisted Bangla/English (`BN` ↔ `EN`) locale toggle in Navbar & Hero/Nav
- [x] Upgrade `multer` 1.x → 2.x (`@types/multer@2`) and re-verify `typecheck`, `test:api` (`7/7`), and `next build`
- [x] Start live dev servers (API `:5000`, Web `:3001` — port `3000` was already in use)
- [x] Deploy both apps to Vercel Production (`https://thikkoro.vercel.app` & `https://thikkoro-api.vercel.app`) with `NEXT_PUBLIC_API_URL` configured; all routes, assets, and API endpoints verified `200 OK`
- [ ] Handover: plug in Supabase, bKash, SSL Wireless, Cloudinary credentials in Vercel env vars (and wire live bKash/Cloudinary API bodies)
