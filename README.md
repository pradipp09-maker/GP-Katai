# Katai Gram Panchayat — Digital Village Portal

Official bilingual (Marathi + English) digital portal and Admin CMS for **Katai Gram Panchayat**, Taluka Bhiwandi, District Thane, Maharashtra.

## Stack
- **Frontend:** React 19, Vite, Tailwind CSS v4
- **Backend:** Node.js + Express (`server.ts`)
- **Database:** MongoDB Atlas (default when `MONGODB_URI` is set)
- **Image Storage:** Cloudinary (unsigned upload preset or signed API credentials)

## Environment Variables
Copy `.env.example` to `.env` (or configure secrets in your hosting dashboard):

- `MONGODB_URI` — MongoDB Atlas connection string (ensure Network Access allows `0.0.0.0/0` for cloud hosting)
- `MONGODB_DB_NAME` — Optional database name (defaults to `katai_gp`)
- `CLOUDINARY_CLOUD_NAME` — Cloudinary cloud name
- `CLOUDINARY_UPLOAD_PRESET` — Cloudinary unsigned upload preset
- `CLOUDINARY_FOLDER` — Project root folder in Cloudinary (defaults to `katai-gp`). Uploads are automatically separated into:
  - `<CLOUDINARY_FOLDER>/gallery` (Gallery photos)
  - `<CLOUDINARY_FOLDER>/development-works` (Development Work photos)
- `ADMIN_EMAIL` / `ADMIN_PASSWORD` — Optional env-based admin credentials (otherwise created on first visit to `#admin`)

## Reusing This Template
1. Edit `src/config/site.config.ts` (village name EN/MR, region, copyright, RTI details, government links, and admin branding).
2. Update initial village records in `src/data/defaultState.ts`, `index.html`, and `metadata.json`.
3. Set `MONGODB_DB_NAME` and `CLOUDINARY_FOLDER` to a unique slug for the new project.

## Upload Limits & Security
Enforced on both client and server via `src/utils/uploadLimits.ts`:
- **Images:** Max **2 MB** (`JPG`, `PNG`, `WebP`, `GIF`) — strictly allow-listed to `gallery` or `development-works` subfolders
- **Documents / PDFs:** Max **5 MB** (`PDF`, `DOC`, `DOCX`, `TXT`, `JPG`, `PNG`, `WebP`)
- Admin mutations and uploads require Bearer session tokens (stored hashed with TTL in MongoDB)

## Documentation
See [`docs/PROJECT_GUIDE.md`](docs/PROJECT_GUIDE.md) for system/workflow flowcharts, reusable component docs, GitHub template setup steps, lessons learned, and roadmap.

## Scripts
- `npm run dev` — Start development server (Express + Vite middleware on port 3000)
- `npm run build` — Build frontend bundle into `dist/`
- `npm run start` — Start production server (`node server.ts`)
- `npm run lint` — TypeScript check (`tsc --noEmit`)
- `npm run check:live` — Run live smoke checks against the running server

