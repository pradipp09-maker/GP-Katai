# Katai Gram Panchayat Portal — Complete Project Guide

A reusable full-stack bilingual (Marathi + English) digital village portal and Admin CMS built with **React 19, Vite, Tailwind CSS v4, Node.js/Express, MongoDB Atlas, and Cloudinary**.

---

## 1. System & Workflow Flowcharts

### A. Overall Architecture

```mermaid
flowchart TD
    subgraph Browser["Browser (React SPA)"]
        Public["Public Pages\nHome · Profile/Wards · Services\nFinances/Works · Gallery · Notices · Contact"]
        AdminGate["Admin Login Gate (#admin)"]
        AdminCMS["Admin CMS\nOverview · Office Info · Wards · Members\nStaff · Stats & Works · Gallery · Notices & Inbox"]
        MemToken["Bearer Token\n(kept in React memory only)"]
    end

    subgraph Server["Node.js + Express (server.ts)"]
        Health["GET /api/health"]
        PublicAPI["Public APIs\nGET /api/portal\nGET /api/tax-lookup\nGET /api/track/:id\nPOST /api/applications\nPOST /api/grievances"]
        AuthAPI["Auth APIs\nGET /api/auth/status\nPOST /api/auth/setup-preview\nPOST /api/auth/login\nPOST /api/auth/logout"]
        Guard["requireAdmin Middleware"]
        AdminAPI["Admin APIs\nGET /api/admin/overview\nPUT /api/admin/site\nPOST/PATCH/DELETE /api/admin/records/*\nPOST /api/admin/upload (2 MB img / 5 MB doc)\nPOST /api/admin/storage/migrate-images\nGET /api/admin/export-data\nPOST /api/admin/import-data"]
    end

    subgraph Cloud["Cloud Services"]
        Mongo[("MongoDB Atlas\nportal_settings · gallery · works\nwards · members · employees\nnotices · tenders · beneficiaries\napplications · grievances · tax_accounts\nadmin_users · admin_sessions (TTL) · audit_logs")]
        Cloudy[("Cloudinary CDN\n<project>/gallery\n<project>/development-works")]
    end

    Public -->|"fetch JSON"| PublicAPI
    AdminGate -->|"email + password"| AuthAPI
    AuthAPI -->|"returns token"| MemToken
    AdminCMS -->|"Authorization: Bearer token"| Guard
    Guard --> AdminAPI

    PublicAPI --> Mongo
    AuthAPI --> Mongo
    Health --> Mongo
    AdminAPI --> Mongo
    AdminAPI -->|"upload image"| Cloudy
    Cloudy -->|"secure_url"| AdminAPI
    Public -->|"loads images directly"| Cloudy
    AdminCMS -->|"loads thumbnails"| Cloudy
```

### B. Image & PDF Upload Flow (With Size Limits)

```mermaid
sequenceDiagram
    actor Admin
    participant UI as FileUploadButton
    participant Check as uploadLimits.ts
    participant API as POST /api/admin/upload
    participant CL as Cloudinary / Storage
    participant DB as MongoDB Atlas

    Admin->>UI: Select image or PDF
    UI->>Check: validateClientUpload(kind, file)
    alt Over limit (Img > 2 MB / Doc > 5 MB) or wrong format
        Check-->>UI: Show clear error immediately
    else Valid file
        UI->>API: Send Bearer token + base64 file
        API->>API: Re-verify auth, MIME type, & byte limit (2 MB / 5 MB)
        API->>CL: Store image in <project>/gallery or <project>/development-works
        CL-->>API: Return permanent URL
        API->>DB: Save audit log entry
        API-->>UI: Return { url, filename, provider, folder, size }
    end
```

### C. Citizen Request & Grievance Tracking Flow

```mermaid
flowchart LR
    Citizen["Citizen"] --> Form["Services or Grievance Form"]
    Form --> API["POST /api/applications\nor POST /api/grievances"]
    API --> Validate["Zod Validation"]
    Validate --> Save[("MongoDB Atlas\nStatus: Submitted")]
    Save --> ID["Tracking ID Returned"]
    ID --> Track["Status Check\nGET /api/track/:id\n(phone masked)"]
    Save --> Inbox["Admin: Notices & Inbox"]
    Inbox --> Update["Update Status & Reply"]
    Update --> Save
```

---

## 2. Upload Size Limits (Single Source of Truth)

Defined once in [`src/utils/uploadLimits.ts`](../src/utils/uploadLimits.ts) and enforced on **both** the browser and the Express server:

| Type | Max Size | Allowed Formats |
| :--- | :--- | :--- |
| **Images** (Gallery / Works) | **2 MB** | JPG, JPEG, PNG, WebP, GIF |
| **Documents** (Notices) | **5 MB** | PDF, DOC, DOCX, TXT, JPG, PNG, WebP |

The Express JSON body parser limit is tightened to **`10mb`** to reject oversized payloads quickly while safely allowing base64-encoded 5 MB PDFs.

---

## 3. Cloudinary Per-Project Folder Structure

Every project keeps its own isolated root folder set by `CLOUDINARY_FOLDER` (for example, `katai-gp`), with **strictly allow-listed** subfolders validated on both client and server (`src/utils/uploadLimits.ts`):

```text
<CLOUDINARY_FOLDER>/
├── gallery/             # Village Gallery photos (Admin → Gallery)
└── development-works/   # Development Work photos (Admin → Stats & Works)
```

Arbitrary folder names or path traversal (`..`, leading/trailing slashes) are rejected with HTTP `400`.

---

## 4. Reusable Components

Located in [`src/components/ui/`](../src/components/ui/):

- **`PageBanner.tsx`** — Consistent dark navy hero banner with eyebrow, title, subtitle, optional grid overlay, and optional right slot (count badge or search box).
- **`FilterTabs.tsx`** — Generic tab/filter button strip used on Gallery, Notices, Village Profile, Citizen Services, Contact, and Admin Inbox.
- **`FileUploadButton.tsx`** — Shared file picker for images and PDFs with built-in format/size validation and allow-listed Cloudinary `folder` support (`gallery` | `development-works`).
- **`AttachmentBadge.tsx`** — Reusable chip to preview/open and remove uploaded notice documents.
- **`SectionCardHeader.tsx`** — Consistent title, subtitle, and counter layout across Admin CMS cards.
- **`EmptyState.tsx`** — Standard empty-list placeholder used across public pages and Admin CMS.

Additional shared components:
- `src/components/SafeImage.tsx` — Image wrapper that cleanly resets fallback state when `src` changes.
- `src/components/Modal.tsx`, `Toast.tsx`, `Reveal.tsx`.

---

## 5. Using This Repository as a Template

1. On GitHub, open your repository → **Settings → General** → check **Template repository**.
2. For each new village/organization, click **Use this template → Create a new repository**.
3. Edit **[`src/config/site.config.ts`](../src/config/site.config.ts)** — single source of truth for village name (EN/MR), region, copyright, RTI office info, school footnote, admin brand, default Cloudinary folder, and official portal links.
4. Update initial sample records in `src/data/defaultState.ts`, `index.html`, and `metadata.json`.
5. Copy `.env.example` to `.env` (or add secrets in your hosting platform):
   - `MONGODB_URI` (make sure Atlas **Network Access** allows `0.0.0.0/0`)
   - `MONGODB_DB_NAME=<new_village_db>`
   - `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_UPLOAD_PRESET`
   - `CLOUDINARY_FOLDER=<new-village-slug>` (automatically creates `/gallery` and `/development-works`)
6. Run `npm install`, `npm run build`, and `npm start`.

---

## 5. Summary of Changes, Lessons Learned & Next Improvements

### What Was Done
- Built single-language (`मराठी` / `EN`) switching across all public pages and removed all fee-related text.
- Improved landing visuals, spacing, and subtle animations.
- Fixed Gallery & Development Works default-seeding, `SafeImage` reload behavior, and keystroke API spam.
- Integrated **Cloudinary** for images (all 20 existing images migrated) and **MongoDB Atlas** with salted `scrypt` admin passwords, TTL-hashed sessions, and JSON backup export/import.
- Enforced **2 MB image / 5 MB PDF** upload limits on both client and server.
- Extracted reusable UI components in `src/components/ui/`.
- Removed unused mockups/helpers and added production security headers, asset caching, and JSON `404` responses for unknown `/api/*` paths.

### Lessons Learned
- Connect **cloud image storage** (Cloudinary) *before* uploading real photos — cloud container disks are ephemeral.
- Keep **media storage** separate from the **database** so you can switch databases without losing images.
- Allow **`0.0.0.0/0`** in MongoDB Atlas **Network Access** when deploying to cloud platforms with dynamic IPs.
- Verify every collection count (or import your backup JSON) immediately after migrating databases.

### Recommended Future Improvements
- Add rate limiting on `/api/auth/login`, `/api/applications`, and `/api/grievances`.
- Split the remaining large Admin editor (`RecordsEditor.tsx`) into smaller reusable table/form components.
- Add Cloudinary transform params (`f_auto,q_auto,w_800`) for faster mobile image loading.
- Remove legacy Supabase fallback code and `@supabase/supabase-js` once you no longer need it.
- Populate official Notices, Tenders, Beneficiaries, and Progress Trackers in Admin.
