# Katai Gram Panchayat Portal — Feature Expansion & Supabase Integration

This plan adds five citizen-facing features inspired by Maharashtra `gpinfo.org` Gram Panchayat portals (such as Anjur GP) and connects the application to your existing **Supabase** PostgreSQL project with **admin-only login** for the CMS—while preserving the current navy, gold, and Devanagari visual design without redesigning the site.

---

### User Review & Critical Decisions

> [!IMPORTANT]
> The decisions below reflect your confirmed preferences from our clarification questions and define the exact scope of this upgrade.

- **Confirmed Features to Add**: Village progress trackers, categorized photo gallery, online tax dues lookup with printable receipts, scheme beneficiaries & tenders directory, and a citizen grievance & feedback desk.
- **Confirmed Database Backend**: Connect to your own existing **Supabase** project (PostgreSQL + Supabase Auth) via server-side environment variables and a ready-to-run SQL setup script.
- **Confirmed Access Control**: **Admin login only** protects the Admin CMS dashboard and all write/update endpoints. Public citizens can browse, check progress, look up tax dues, download receipts, submit applications or grievances, and track their IDs without logging in.
- **Visual Design Preservation**: All new sections and tabs will reuse the existing `#12345A` navy, `#E5B957` gold, `#245C89` steel blue, and `#F4F6F9` surface palette with `Noto Sans Devanagari` and `IBM Plex Mono` typography.

> [!NOTE]
> Because this environment does not yet hold your Supabase credentials, the app will gracefully support preview mode when `SUPABASE_URL`, `SUPABASE_ANON_KEY`, or `SUPABASE_SERVICE_ROLE_KEY` are not yet set, and will switch seamlessly to live Supabase storage and authentication once you add those keys in Settings → Secrets and run the provided SQL schema inside your Supabase SQL Editor.

---

### 1. Overview & Core Concept

- **What It Does**: Upgrades the existing Katai Gram Panchayat portal into a full-featured rural e-governance platform backed by Supabase PostgreSQL. Citizens gain transparent visibility into village development progress, scheme beneficiaries, active tenders, photo records, property/water tax dues, and a trackable grievance desk.
- **Target Audience**:
  - *Village Citizens*: Check tap water/sanitation progress, browse gallery events, verify tax dues, print receipts, check tender/beneficiary lists, and lodge or track complaints.
  - *Gram Panchayat Admins (Gramsevak / Authorized Staff)*: Sign in securely to update village content, manage tax records, publish tenders and beneficiaries, upload gallery items, update progress percentages, and triage citizen applications and grievances.
- **Key Value**: Brings complete `gpinfo.org`-style transparency and citizen convenience into the current Katai GP design with real cloud persistence and protected administration.

---

### 2. User Experience & Visual Design

- **Key User Flows**:
  1. **Village Progress Trackers (Homepage Section)**: Placed naturally below the Development Works & Financial Transparency block on the existing homepage, showing four clear progress bars with exact unit counts and percentages: Tap Water Connections, Household Sanitation / Toilets, Electricity Connections, and Solid Waste Management.
  2. **Categorized Photo Gallery (Homepage Preview + Dedicated Filterable Modal/View)**: Displays village highlights with interactive category filter buttons (`All`, `GP Office`, `Gram Sabha`, `National Days`, `Mahila Sabha`, `Tree Plantation`, `Works`). Clicking any photo opens a high-resolution lightbox modal with bilingual caption and date.
  3. **Online Tax Dues Lookup & Receipts (Citizen Services → Downloads & Tax Tab)**: Enhances the existing Tax tab with a clean lookup search by House/Namuna 8 Number or Owner Name, displaying property tax, water tax, arrears, rebate eligibility, and payment status (`Paid` / `Due`), plus a one-click **Print / Download Official Receipt** action (alongside the existing rate schedule and estimator).
  4. **Scheme Beneficiaries & Active Tenders (Citizen Services → Schemes & Tenders Tab + Homepage Notice Link)**: Adds a clean filterable table for **Active Tenders** (Ref ID, Work Title, Estimated Cost, Closing Date, Status, Details/Download) and **Scheme Beneficiaries** (PMAY Housing, Jal Jeevan Tap Connection, Pension/Welfare, Ward filter, Masked Name/ID for privacy, Fiscal Year, Approval Status).
  5. **Citizen Grievance & Feedback Desk (Citizen Services → Grievance Desk Tab)**: Lets residents submit a complaint or suggestion (Category: Water Supply, Roads & Drainage, Streetlights, Sanitation, Tax/Certificate, General; Ward; Description; Contact), returns an instant tracking code (e.g., `GRV-2026-XXXX`), and lets anyone track resolution status and official admin remarks.
  6. **Admin CMS Authentication Gate**: Visiting Admin CMS shows a clean navy-and-gold **Admin Sign-In** screen (email + password backed by Supabase Auth) when not authenticated. After signing in, admins access all existing CMS tabs plus new management sections for **Progress Trackers**, **Photo Gallery**, **Tax Dues Ledger**, **Schemes & Tenders**, and **Grievances Queue**.

- **Visual Identity & Theme (Preserved)**:
  - *Palette*: Deep Civic Navy (`--color-light-primary: #12345A`), Governance Steel Blue (`#245C89`), Official Gold Accent (`#E5B957`), Neutral Canvas (`#F4F6F9`), Pure White Cards (`#FFFFFF`), Hairline Borders (`#CBD5E1`).
  - *Typography*: `Noto Sans Devanagari` for Marathi/English headings and body prose; `IBM Plex Mono` with tabular numerals for all financial figures, tax IDs, tender references, tracking codes, and progress percentages.
  - *Zero-Pill Restraint & Density*: Static metadata (dates, fiscal years, categories, statuses) rendered as crisp unboxed inline text with separators; rounded segmented styling reserved strictly for interactive filter buttons and primary actions. No full redesign of the existing header, hero, statistics strip, leadership block, or footer.

- **Interactive Feedback & Motion**:
  - Smooth 150–200ms hover and tab transitions, clear inline validation on lookup and submission forms, clean empty states when searches yield no records, loading skeletons during Supabase fetches, and subtle bottom-right confirmation toasts after updates or submissions.

---

### 3. Key Product Decisions & Trade-Offs

- **Keep Existing Layout Intact**
  - *Chosen Approach*: Add the new progress trackers and photo gallery preview as cohesive bands matching the current homepage rhythm, and integrate tax lookup, schemes/tenders, and grievances as new tabs inside the existing Citizen Services section rather than overhauling navigation or aesthetics.
  - *Why*: Directly honors your request not to redesign the website while keeping the desktop top bar clean and scannable on all screen sizes.
  - *Alternatives Considered*: Creating separate standalone top-level routes for every feature (rejected because it crowds the existing header bar).

- **Server-Proxied Supabase Integration with Safe Env Boundaries**
  - *Chosen Approach*: Place all privileged Supabase operations (admin mutations, citizen grievance/application writes, and JWT validation) behind an Express backend API layer inside this app, reading credentials strictly from server-side environment variables, paired with a complete SQL schema and Row-Level Security (RLS) migration file for your Supabase project.
  - *Why*: Keeps your `SUPABASE_SERVICE_ROLE_KEY` completely hidden from browsers, enforces real server-side admin verification on every CMS write, and lets you configure Supabase cleanly without exposing secrets in client bundles.
  - *Alternatives Considered*: Direct browser-only writes using the anon key (rejected because it weakens admin CMS access control).

- **Graceful Local Fallback for Unconfigured Preview**
  - *Chosen Approach*: When Supabase environment variables are not yet present in the preview runtime, public pages remain fully interactive with seeded Katai GP data persisted locally, and Admin CMS clearly shows whether it is running in connected Supabase mode or setup mode (never displaying fake "connected" status).
  - *Why*: Ensures the app compiles and works cleanly immediately while giving you a one-step transition to live Supabase data as soon as your project keys are added.

---

### 4. Technical Architecture & Data Strategy *(Technical Reference)*

```
┌─────────────────────────────────────────────────────────────────────┐
│                     Browser Client (React + Vite)                   │
│                                                                     │
│  Public Portal (No Login)          Admin CMS (Admin Login Required) │
│  ├─ Homepage                       ├─ Sign-In Gate (Bearer Token)   │
│  │  ├─ Hero / Stats / Leadership   ├─ Content & Bilingual Editor    │
│  │  ├─ Services / Works / Finance  ├─ Progress & Gallery Manager    │
│  │  ├─ Progress Trackers (New)     ├─ Tax Ledger, Wards & Members   │
│  │  ├─ Photo Gallery (New)         ├─ Tenders & Beneficiaries       │
│  │  └─ Notices & Gov Links         ├─ Applications & Grievances     │
│  ├─ Village Profile & Wards        └─ Roles, SEO & Audit Logs       │
│  └─ Citizen Services & RTI                                          │
│     ├─ Certificates & Tracker                                       │
│     ├─ Self Declarations & RTI                                      │
│     ├─ Tax Lookup & Receipts (New)                                  │
│     ├─ Schemes & Tenders (New)                                      │
│     └─ Grievance Desk (New)                                         │
└───────────────────────────────┬─────────────────────────────────────┘
                                │ HTTPS JSON (Bearer JWT on /api/admin/*)
┌───────────────────────────────▼─────────────────────────────────────┐
│                    Express Backend Proxy (`/api/*`)                 │
│                                                                     │
│  Public Routes                     Protected Admin Routes           │
│  ├─ GET  /api/portal               ├─ GET    /api/admin/overview    │
│  ├─ GET  /api/tax-lookup           ├─ PUT    /api/admin/site        │
│  ├─ GET  /api/track/:id            ├─ CRUD   /api/admin/records/*   │
│  ├─ POST /api/applications         ├─ PATCH  /api/admin/tax/:id     │
│  └─ POST /api/grievances           ├─ PATCH  /api/admin/requests/*  │
│                                    └─ POST   /api/auth/login        │
└───────────────────────────────┬─────────────────────────────────────┘
                                │ Parameterized Supabase SDK Calls
┌───────────────────────────────▼─────────────────────────────────────┐
│                  Your External Supabase Project                     │
│  ├─ PostgreSQL Tables (RLS Enabled) + SQL Schema Migration Script   │
│  └─ Supabase Auth (Email/Password Admin Accounts)                   │
└─────────────────────────────────────────────────────────────────────┘
```

- **Data Model (Supabase PostgreSQL Tables)**:
  - `site_settings` — bilingual hero/welcome copy, GP code, contact info, financial year, SEO metadata, last published timestamp.
  - `village_stats` — population, gender counts, households, schools, area, category breakdown, 15th Finance Commission tied/untied/own-source totals.
  - `progress_trackers` — key, bilingual label, covered count, total count, percentage, unit label, updated date (tap water, sanitation, electricity, waste management).
  - `gallery_items` — title (EN/MR), category, image URL, caption, event date, featured flag.
  - `tax_accounts` — Namuna 8 / house number, ward, owner name, property category, property tax, water tax, arrears, discount/rebate, status (`Paid` / `Due`), receipt number, paid date.
  - `scheme_beneficiaries` — scheme name (PMAY, Jal Jeevan, etc.), beneficiary display name (privacy-friendly format), ward, fiscal year, benefit amount/type, status.
  - `tenders` — ref ID, bilingual title, department/fund source, estimated cost, closing date, status, summary.
  - `wards`, `members`, `employees`, `development_works`, `notices`, `declarations`, `cms_modules`, `audit_logs`.
  - `citizen_applications` — tracking ID, service name, applicant, mobile, ward, notes, status.
  - `grievances` — tracking ID (`GRV-2026-XXXX`), category, ward, citizen name, mobile, description, admin remark, status (`Submitted` / `In Progress` / `Resolved`).
  - `admin_profiles` — links authorized Supabase Auth user IDs to CMS roles (`admin`, `clerk`, `editor`).

- **Interactive Component & State Mapping**:
  - **Public Reads**: On load, the client fetches `/api/portal` (returning non-sensitive public tables; private mobile numbers and raw citizen queues are never exposed publicly).
  - **Tax Lookup**: Queries `/api/tax-lookup?q=...` with sanitized search terms and returns matching tax records for display and printable receipt generation.
  - **Application & Grievance Submission**: Validates inputs client-side and server-side, writes to Supabase via backend routes, returns the generated tracking ID, and exposes status-only lookup via `/api/track/:id` (showing no personal phone numbers to unauthenticated callers).
  - **Admin Authentication & Mutations**: Admin login exchanges email/password through `/api/auth/login` (backed by Supabase Auth) and holds the short-lived access token in React memory (never persisted in browser `localStorage`). Every `/api/admin/*` request passes `Authorization: Bearer <token>`, which the Express server validates against Supabase Auth and verifies membership in `admin_profiles` before running any database write.

- **Security Safeguards Built In**:
  - **Keys Stay Server-Side**: `SUPABASE_URL`, `SUPABASE_ANON_KEY`, and `SUPABASE_SERVICE_ROLE_KEY` are read exclusively via server `process.env` (never prefixed with `VITE_` or exposed to client bundles), with empty placeholders documented in `.env.example`.
  - **Strict Access Control & RLS**: All database tables enable Row-Level Security so public anonymous access is tightly scoped, and every admin write route verifies a live Supabase session token plus authorized role membership on the server.
  - **Validated & Safe Rendering**: All search and form inputs are strictly validated and parameterized through Supabase client methods, printable receipts and dynamic links use safe text rendering without raw HTML injection, and image URLs are restricted to safe `http:`/`https:` or local asset paths.

- **Supabase Setup Steps (Provided Upon Approval)**:
  1. Run the generated `supabase/schema.sql` script in your Supabase project's **SQL Editor** to create all tables, RLS policies, and seed initial Katai GP records.
  2. Create your first admin email/password account in Supabase **Authentication → Users** and insert its user ID into `admin_profiles`.
  3. Add `SUPABASE_URL`, `SUPABASE_ANON_KEY`, and `SUPABASE_SERVICE_ROLE_KEY` in AI Studio **Settings → Secrets**.
