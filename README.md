# AV Films — Public Website & Private Studio Management System

Complete Next.js 15 (App Router) + TypeScript + Tailwind CSS v4 application for **AV Films** (Pimpri, Pune, Maharashtra).

## Quick Start (Local)

1. Install dependencies:
   ```bash
   npm install
   ```
2. Copy environment template:
   ```bash
   cp .env.example .env.local
   ```
   Set a strong `STUDIO_SESSION_SECRET`, `STUDIO_ADMIN_EMAIL`, and `STUDIO_ADMIN_PASSWORD`.
   *(If unset during local testing, default login credentials are `owner@avfilms.in` / `avfilms2026`.)*
3. Run development server:
   ```bash
   npm run dev
   ```
   - Public website: `http://localhost:3000/`
   - Portfolio: `http://localhost:3000/work`
   - Services: `http://localhost:3000/services`
   - About: `http://localhost:3000/about`
   - Enquiry form: `http://localhost:3000/enquire`
   - Private Studio login: `http://localhost:3000/studio/login`

## Verification Scripts

```bash
npm run test:domain   # Pure integer-paise money, deliverables, phone & conflict checks
npm run typecheck     # TypeScript strict check
npm run build         # Production Next.js build
```

## Architecture Overview

- **Public site** (`src/app/(public)/*`) preserves AV Films' exact Portra 400 editorial palette (`#F7F4EE`, `#1F1B16`, `#B84A27`), brushed-gold logo (`public/images/logo.png`), typography (`Cormorant Garamond`, `DM Sans`, `JetBrains Mono`), team (`Ankush Mourya` & `Vedant Waghmare`), 32 real local gallery frames (`public/gallery/`), and 13 real Google Drive reels from `av-films-portfolio.vercel.app`.
- **Private Studio** (`src/app/studio/*`) is protected by server-side signed HTTP-only cookie authentication (`scryptSync` password hashing + HMAC-SHA256 session tokens). Public registration is disabled.
- **Storage**:
  - Default `DATA_PROVIDER=local` persists atomically to `.data/studio-db.json` (git-ignored) so every workflow works out of the box across refreshes and restarts.
  - Ready for Firebase production (`DATA_PROVIDER=firebase`, `firestore.rules`, `storage.rules` included).
- **Scheduled Reminders**:
  - `vercel.json` runs `/api/studio/reminders/tick` every 15 minutes (protect with `CRON_SECRET` in production).
  - Manual WhatsApp actions open prefilled messages honestly labeled as prepared rather than sent.

## Deploying to Vercel

1. Push this repository to GitHub / GitLab and import into Vercel.
2. Add environment variables from `.env.example` (at minimum `STUDIO_SESSION_SECRET`, `STUDIO_ADMIN_EMAIL`, `STUDIO_ADMIN_PASSWORD`, `CRON_SECRET`).
3. For persistent cloud storage on serverless hosts like Vercel, configure **Firebase** (`DATA_PROVIDER=firebase` + Firebase Admin keys) since Vercel's local filesystem is ephemeral. Deploy `firestore.rules` and `storage.rules` to your Firebase project.
