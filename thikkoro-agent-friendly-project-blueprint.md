# Project Specification: ThikKoro (ঠিককরো)

> **Context for AI Coding Agents:** This document is the single source of truth for building **ThikKoro**, a two-sided freelance marketplace for home & office appliance repair in Bangladesh. It operates on a **Cash-on-Service + Lead-Credit** model. The project MUST be built as a **Portfolio-Grade Demo** using an **Adapter/Provider Pattern** so that all third-party services (Payment, SMS OTP, Storage, DB) run seamlessly in `demo` mode with zero cost, and can be swapped to `production` credentials via `.env` before client handover.

---

## 1. Detailed Concept & Product Vision

### 1.1 The Problem (Bangladesh Market Context)

In Bangladesh, the home and office appliance repair market (AC, Refrigerator, Washing Machine, IPS/UPS, Generator, CCTV, Photocopier, Printer, Water Purifier, etc.) is massive yet heavily fragmented:

* **For Customers (Homes & Offices):** Finding a trustworthy, skilled technician nearby is difficult. Local mechanics lack transparent pricing, verification, or accountability, while managed service platforms (e.g., Sheba.xyz, 1000FiX) charge high agency commissions (20–30%) and restrict users from choosing their own technician. Furthermore, most users cannot diagnose technical faults themselves, leading to wasted "inspection visits."
* **For Skilled Technicians:** Thousands of trained technicians working under major brands (Walton, Singer, Samsung, LG) or local shops want to earn extra side income during off-days or evenings, but they lack a direct, zero-investment platform to find nearby customers without paying steep agency cuts.

### 1.2 The Solution: ThikKoro (ঠিককরো)

**ThikKoro** is a **Two-Sided, Need-Based Freelance Marketplace** (a localized hybrid of TaskRabbit, Thumbtack, and Upwork) specifically designed for home and office appliance servicing in Bangladesh:

* **Problem-First Job Posting:** General users and office admins post their exact appliance issues with photos, a short text description, or a 15-second Bangla voice note. Nearby technicians immediately understand the fault and bring the right spare parts on the first visit.
* **Direct Technician Discovery (Service Catalog):** Technicians can also list their own services, specialties, and base visit fees on their profiles so customers can browse and reach out directly.
* **100% Cash-on-Service:** Customers pay zero upfront fees to the platform. Once the repair is completed on-site, the customer pays the technician directly in cash—maximizing user trust and eliminating payment friction in Bangladesh.

### 1.3 Core Monetization & Anti-Bypass Mechanics

Because payments happen directly in cash, taking a post-job commission is prone to platform bypass. ThikKoro solves this with a **Lead-Credit Model**:

* Customer contact details (`phone` and `exactAddress`) are **masked** on the public job feed.
* To contact a customer and claim a lead, a verified technician spends a small amount of pre-paid **Lead Credits** (e.g., 20–50 BDT, topped up via bKash/Nagad) to unlock the job.
* Each job has a strict cap of **`max_unlocks = 3`** technicians to prevent customer spam and ensure high conversion for technicians who spend credits.

### 1.4 End-to-End User Journeys

1. **Customer Journey:** Signs in via Phone OTP $\rightarrow$ Posts an appliance issue (Category, Area, Description, Photos/Voice Note) $\rightarrow$ Receives calls from up to 3 nearby verified technicians $\rightarrow$ Agrees on price & gets the appliance repaired $\rightarrow$ Pays cash on-site $\rightarrow$ Marks job as `COMPLETED` and leaves a rating/review.
2. **Technician Journey:** Registers & uploads NID + Live Selfie for verification $\rightarrow$ Tops up Lead-Credit Wallet $\rightarrow$ Browses nearby open jobs filtered by area & skill $\rightarrow$ Unlocks a high-intent job using credits $\rightarrow$ Contacts customer directly, completes the repair, and collects 100% of the service fee in cash.
3. **Admin Journey:** Reviews technician NID/Selfie submissions in the verification queue $\rightarrow$ Approves verified badges $\rightarrow$ Configures category-wise Lead-Credit unlock costs $\rightarrow$ Monitors platform activity and credit transactions.

### 1.5 Key Differentiators

* **Open Marketplace vs. Managed Agency:** Unlike catalog-only platforms that auto-assign workers, ThikKoro empowers both sides with open job feeds, direct communication, and competitive pricing.
* **Bangla-First & Low-Friction UX:** Designed for low tech-literacy technicians with simple Bangla labels, voice-note issue posting, and 1-click job unlock.
* **Trust Layer:** Mandatory NID + Selfie verification and post-job customer reviews build safety for letting technicians into homes and offices.

---

## 2. Brand Identity, Color Psychology & Theme Concept

### 2.1 Locked Brand Assets

* **Brand Name:** `ThikKoro` (ঠিককরো)
* **Locked Logo:** Minimalist Wordmark featuring a **Checkmark** on `i` and a **Negative-Space Wrench** inside `K`.
* **App Icon:** `K` or `TK` Monogram with negative-space wrench on Deep Trust Teal background.
* **Typography:**
  * **English:** `Plus Jakarta Sans` (Bold Rounded Geometric Sans-Serif for headings & UI).
  * **Bangla:** `Hind Siliguri` (Clean, highly legible for low-end mobile screens).
* **UX Localization:** Bangla-first with English technical terms (`next-intl` ready).

### 2.2 Color Psychology Analysis (Based on Locked Logo)

The entire UI theme is engineered around the psychological triggers of a **home/office repair marketplace**—balancing **anxiety reduction** (letting a stranger into one's home) with **instant action** (fixing a broken AC/Fridge urgently):

| Color Role | Name & Hex | Human Psychology & Market Rationale | UI Application Rules |
| :--- | :--- | :--- | :--- |
| **Primary** | **Deep Trust Teal** `#0D4F4F` | Combines the **reliability & safety of Blue** with the **calmness & harmony of Green**. Subconsciously lowers customer anxiety about letting an unknown technician into their home or office, while projecting B2B corporate professionalism. | Navbar, Primary Headers, Verified Badges, Active Tabs, Customer Primary Buttons. |
| **Primary Hover / Dark** | **Midnight Teal** `#083333` | Reinforces depth, authority, and stability without feeling harsh like pure black. | Button hover states, Footer background, Dark accents. |
| **Primary Tint** | **Soft Mint Mist** `#E6F4F1` | Evokes cleanliness, fresh air (AC/cooling), and relief after a problem is solved. | Active card highlights, Verified info banners, Icon containers. |
| **Accent / CTA** | **Warm Action Amber** `#F59E0B` | Triggers **urgency, warmth, energy, and optimism** without the panic or danger signal of pure red. Drives high click-through rates for time-sensitive actions. | Main CTAs (`Post Issue`, `Unlock Lead`, `Top Up Credits`), Star Ratings, Checkmark accents. |
| **Accent Hover** | **Deep Amber** `#D97706` | Maintains high contrast and tactile feedback on interaction. | Accent button hover states, Urgent tags. |
| **Background** | **Clean Slate** `#F8FAFC` | Reduces visual fatigue and makes photo/voice job cards pop clearly. | Main page canvas (`bg-slate-50`). |
| **Surface / Card** | **Pure White** `#FFFFFF` | Signals transparency, hygiene, and organized structure (contrasting the unorganized local mechanic market). | Job Cards, Technician Profile Cards, Modals. |
| **Text Primary** | **Deep Slate** `#0F172A` | Softer than `#000000` for comfortable reading in both Bangla and English. | Headings, Job Titles, Key Numbers. |
| **Text Secondary** | **Muted Slate** `#475569` | Keeps metadata scannable without cluttering the interface. | Descriptions, Timestamps, Masked Phone Numbers. |
| **Semantic: Success** | **Emerald** `#10B981` | Instant confirmation of resolution (`Completed`, `NID Verified`, `Cash Paid`). | Status pills, Toast notifications. |
| **Semantic: Danger** | **Rose Red** `#EF4444` | Reserved strictly for errors, low wallet balance, or job cancellation. | Error alerts, Insufficient credit warnings. |

### 2.3 Theme Concept: "Calm Trust, Instant Action" (60-30-10 Rule)

To ensure the app feels premium, uncluttered, and easy to use for both corporate admins and local technicians, AI agents MUST follow the **60-30-10 Visual Hierarchy**:

* **60% Neutral Canvas (`#F8FAFC` & `#FFFFFF`):** Keeps the interface airy, clean, and readable on budget Android phones.
* **30% Deep Trust Teal (`#0D4F4F` & `#E6F4F1`):** Anchors navigation, trust signals, and structural elements so users feel secure.
* **10% Warm Action Amber (`#F59E0B`):** Strictly reserved for high-intent actions (`সমস্যা পোস্ট করুন`, `Unlock Contact`, `ক্রেডিট যোগ করুন`) so the user's eye naturally lands on the next step.

### 2.4 CSS Variables / Tailwind Theme Tokens (Agent-Ready)

```css
:root {
  --color-primary: #0D4F4F;        /* Deep Trust Teal */
  --color-primary-hover: #083333;  /* Midnight Teal */
  --color-primary-soft: #E6F4F1;   /* Soft Mint Mist */
  
  --color-accent: #F59E0B;         /* Warm Action Amber */
  --color-accent-hover: #D97706;   /* Deep Amber */
  --color-accent-soft: #FEF3C7;    /* Soft Amber Tint */

  --color-bg: #F8FAFC;             /* Clean Slate */
  --color-surface: #FFFFFF;        /* Pure White */
  --color-border: #E2E8F0;         /* Subtle Slate Border */

  --color-text-main: #0F172A;      /* Deep Slate */
  --color-text-muted: #475569;     /* Muted Slate */

  --color-success: #10B981;        /* Emerald */
  --color-danger: #EF4444;         /* Rose Red */
}
```

---

## 3. Core Business Logic & Technical Constraints

1. **Cash-on-Service:** Customers pay technicians directly in cash after service completion. No upfront payment is required from customers.
2. **Lead-Credit Monetization:**
   * Customer job posts display masked contact info (`017XX-XXXXXX`, Area only) to technicians.
   * Technicians must spend Lead Credits (e.g., `20–50 BDT`) from their wallet to unlock the customer's phone number and exact address.
   * **Spam Prevention:** A single job can be unlocked by a maximum of `3` technicians (`max_unlocks = 3`).
3. **Concurrency Safety (CRITICAL):**
   * Job unlocking MUST execute inside an atomic database transaction (`prisma.$transaction`).
   * Inside the transaction: verify wallet balance $\ge$ `unlock_cost`, verify current unlock count $<$ `max_unlocks`, verify technician hasn't already unlocked this job, deduct balance, insert `job_unlocks` record, and log `credit_transactions`.
4. **Demo-First Plug-and-Play:**
   * All external dependencies MUST be abstracted behind TypeScript interfaces (`IPaymentProvider`, `ISmsProvider`, `IStorageProvider`).
   * Include a floating **Demo Role Switcher** in the navbar (`Customer` | `Technician` | `Admin`) for portfolio reviewers.

---

## 4. Tech Stack (Free-Tier & Production-Ready)

* **Frontend:** Next.js (App Router), TypeScript, Tailwind CSS, `shadcn/ui`, Lucide Icons.
* **Backend:** Node.js, Express.js (or NestJS), TypeScript, Zod (Validation), JWT Auth.
* **Database & ORM:** PostgreSQL (Neon / Supabase Free Tier) + Prisma ORM.
* **Maps & Location:** Leaflet.js + OpenStreetMap + Static JSON for Dhaka Areas (Uttara, Mirpur, Dhanmondi, Gulshan, Banani, etc.).
* **Hosting:** Vercel (Frontend), Render/Koyeb (Backend), Neon (Database).

---

## 5. Repository & Folder Structure

```text
thikkoro/
├── apps/
│   ├── web/                          # Next.js App Router Frontend
│   │   ├── src/
│   │   │   ├── app/                  # Routes: (public), (customer), (technician), (admin)
│   │   │   ├── components/           # UI components + DemoRoleSwitcher
│   │   │   ├── lib/                  # API client, auth helpers, area JSON
│   │   │   └── hooks/
│   └── api/                          # Express + TypeScript Backend
│       ├── prisma/
│       │   ├── schema.prisma         # Full PostgreSQL schema
│       │   └── seed.ts               # Automated demo data seeder
│       ├── src/
│       │   ├── config/
│       │   │   └── env.ts            # Zod-validated environment variables
│       │   ├── providers/            # Pluggable Adapter Layer
│       │   │   ├── payment/
│       │   │   │   ├── payment.interface.ts
│       │   │   │   ├── mock-payment.provider.ts
│       │   │   │   ├── bkash.provider.ts
│       │   │   │   └── payment.factory.ts
│       │   │   ├── sms/
│       │   │   │   ├── sms.interface.ts
│       │   │   │   ├── mock-sms.provider.ts
│       │   │   │   └── ssl-sms.provider.ts
│       │   │   └── storage/
│       │   │       ├── storage.interface.ts
│       │   │       ├── local-storage.provider.ts
│       │   │       └── cloudinary.provider.ts
│       │   ├── modules/
│       │   │   ├── auth/             # OTP login, JWT, Demo quick-login
│       │   │   ├── jobs/             # Job CRUD, masking, unlock transaction
│       │   │   ├── technicians/      # Profile, NID verification, service catalog
│       │   │   ├── wallet/           # Balance, top-up, transaction history
│       │   │   ├── reviews/          # Post-job rating & feedback
│       │   │   └── admin/            # NID approval, category credit pricing
│       │   ├── middlewares/          # Auth guard, Role guard, Error handler
│       │   └── app.ts
│       └── .env.example
```

---

## 6. Environment Switchboard (`.env.example`)

```env
# System Mode
APP_MODE="demo"                     # "demo" | "production"
PORT=5000
JWT_SECRET="replace-with-secure-secret"
DATABASE_URL="postgresql://user:pass@localhost:5432/thikkoro"

# Pluggable Provider Flags
PAYMENT_PROVIDER="mock"             # "mock" | "bkash"
SMS_PROVIDER="mock"                 # "mock" | "sslwireless"
STORAGE_PROVIDER="local"            # "local" | "cloudinary"

# Demo Mode Defaults (Ignored when APP_MODE="production")
DEMO_FIXED_OTP="123456"

# Production Credentials (Plug in before client handover)
BKASH_APP_KEY=""
BKASH_APP_SECRET=""
BKASH_USERNAME=""
BKASH_PASSWORD=""
SSL_SMS_API_TOKEN=""
CLOUDINARY_URL=""
```

---

## 7. Database Schema Specification (Prisma)

Agents should implement the following core models in `prisma/schema.prisma`:

| Model | Key Fields & Relations | Constraints / Notes |
| :--- | :--- | :--- |
| **`User`** | `id`, `phone` (unique), `name`, `role` (`CUSTOMER \| TECHNICIAN \| ADMIN`), `area`, `isVerified`, `createdAt` | Primary auth entity |
| **`TechnicianProfile`** | `id`, `userId` (FK), `nidNumber`, `selfieUrl`, `skills` (`String[]`), `serviceAreas` (`String[]`), `verificationStatus` (`PENDING \| APPROVED \| REJECTED`), `ratingAvg` | 1-to-1 with `User` |
| **`TechnicianService`** | `id`, `technicianId` (FK), `title`, `category`, `baseVisitFee`, `description`, `isActive` | Technician's own catalog |
| **`Job`** | `id`, `customerId` (FK), `category`, `title`, `description`, `area`, `exactAddress`, `contactPhone`, `mediaUrls` (`String[]`), `voiceNoteUrl`, `unlockCost`, `maxUnlocks` (default `3`), `status` (`OPEN \| ASSIGNED \| COMPLETED \| CANCELLED`) | `contactPhone` & `exactAddress` masked in API unless unlocked |
| **`JobUnlock`** | `id`, `jobId` (FK), `technicianId` (FK), `creditsSpent`, `unlockedAt` | `@@unique([jobId, technicianId])` |
| **`Wallet`** | `id`, `technicianId` (FK), `balance` (Int), `updatedAt` | 1-to-1 with `TechnicianProfile` |
| **`CreditTransaction`** | `id`, `walletId` (FK), `type` (`TOPUP \| UNLOCK_DEDUCT \| REFUND`), `amount`, `provider` (`MOCK \| BKASH`), `trxId`, `status`, `createdAt` | Immutable ledger |
| **`Review`** | `id`, `jobId` (FK), `customerId` (FK), `technicianId` (FK), `rating` (1-5), `comment`, `createdAt` | Updates `ratingAvg` |

---

## 8. Pluggable Provider Interfaces

### `IPaymentProvider`

* `initiateTopUp(userId: string, amount: number): Promise<{ checkoutUrl?: string; trxId: string }>`
* `verifyPayment(trxId: string): Promise<{ success: boolean; amount: number }>`
* *Demo Behavior:* `MockPaymentProvider` auto-approves top-ups and generates a `MOCK-TRX-XXXX` ID.

### `ISmsProvider`

* `sendOtp(phone: string, otp: string): Promise<boolean>`
* *Demo Behavior:* `MockSmsProvider` logs the OTP to console and accepts `DEMO_FIXED_OTP` (`123456`).

### `IStorageProvider`

* `uploadFile(file: Express.Multer.File, folder: string): Promise<string>`
* *Demo Behavior:* `LocalStorageProvider` saves to `/uploads` and returns a local static URL.

---

## 9. Core API Endpoints

### Auth

* `POST /api/auth/request-otp` — Sends OTP (Mock or Real).
* `POST /api/auth/verify-otp` — Verifies OTP and returns JWT.
* `POST /api/auth/demo-login` — *(Demo Mode Only)* Instant login as seeded Customer, Technician, or Admin.

### Jobs & Lead Unlock

* `POST /api/jobs` — Customer posts an appliance issue (with photos & optional voice note).
* `GET /api/jobs` — Returns nearby open jobs (masks `contactPhone` and `exactAddress` if not unlocked by requesting technician).
* `POST /api/jobs/:id/unlock` — Executes atomic transaction to deduct Lead Credits and return unmasked contact details.
* `PATCH /api/jobs/:id/status` — Customer updates status (`ASSIGNED` / `COMPLETED`).

### Technicians & Services

* `GET /api/technicians` — Public directory filtered by `area` and `category`.
* `POST /api/technicians/services` — Technician lists their own service & visit fee.
* `POST /api/technicians/verify` — Submits NID & selfie for admin approval.

### Wallet & Admin

* `GET /api/wallet` — Returns balance and `credit_transactions`.
* `POST /api/wallet/topup` — Triggers `IPaymentProvider` to add credits.
* `PATCH /api/admin/technicians/:id/verify` — Admin approves/rejects technician NID.

---

## 10. Agent Execution Roadmap (Step-by-Step)

When building this project, execute in the following strict order:

1. **Phase 1: Backend Foundation & DB**
   * Initialize Express + TypeScript + Zod + Prisma.
   * Implement `schema.prisma` and run initial migration.
   * Create `prisma/seed.ts` with 1 Admin, 3 Customers, 5 Verified Technicians (Uttara/Mirpur), 10 sample appliance jobs (AC, Fridge, IPS, Printer), and initial wallet balances.
2. **Phase 2: Pluggable Providers & Auth**
   * Implement `payment`, `sms`, and `storage` interfaces + `mock` providers + factory switchers.
   * Build Auth module with JWT, Role Middleware, and Demo Quick-Login endpoint.
3. **Phase 3: Core Marketplace & Wallet Engine**
   * Build Jobs CRUD with response masking logic.
   * Build Atomic Job Unlock (`prisma.$transaction`) and Wallet Top-Up flow.
   * Build Technician Directory, Service Catalog, and Admin Verification endpoints.
4. **Phase 4: Frontend (Next.js + Tailwind)**
   * Set up brand theme (`#0D4F4F` Teal + `#F59E0B` Amber) using the CSS tokens in Section 2.4 and floating **Demo Role Switcher**.
   * Build Customer Dashboard (Post Issue form with photo/voice upload, Job Tracker, Technician Directory).
   * Build Technician Dashboard (Nearby Job Feed, 1-Click Unlock modal, Mock bKash Top-Up modal, My Services).
   * Build Admin Panel (NID Verification Queue & Stats).