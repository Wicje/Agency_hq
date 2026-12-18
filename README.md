# Agency HQ

> **Live Demo:** https://agency-hq-xi.vercel.app · **Studio HQ:** https://agency-hq-xi.vercel.app/hq · **Client Inquiry:** https://agency-hq-xi.vercel.app/inquire

A unified **Personal & Agency Operating System** built around a zero-friction **Build-in-the-Loop** workflow. Agency HQ combines a public portfolio showroom, a private founder/team back office, and passwordless magic-link client portals in a single Next.js application.

---

## Surfaces & Core Workflows

### 1. Public Showroom (`/`, `/work/[slug]`, `/inquire`)
- Editorial studio landing page with interactive Fabric Kit `Accordion` & `CardStack` service showcases.
- Live portfolio case studies published directly from completed HQ projects ("Close the Loop").
- Structured client inquiry form (`/inquire`) that automatically creates a `Lead` project and drafts a founder-review proposal.

### 2. Private Studio HQ (`/hq/*`)
- **Studio Overview (`/hq`):** Smooth project progress tracking, a live **Team Build Activity** feed with Fabric Kit `PullToRefresh` + 1-click GitHub commit syncing (so co-founder pushes surface immediately), and an interactive 4-column drag-and-drop board (**To do · Doing · Scheduled · Completed**).
- **New Session & Studio Tool Connections (`/hq/search`):** Reactive `Drape` AI orb, cross-workspace search, and interactive sheets to connect **GitHub**, **Vercel**, **Figma**, **Notion**, **Supabase**, **Gmail**, **Google Calendar**, and **Google Meet**.
- **Projects & Workspace (`/hq/projects`, `/hq/projects/[id]`):**
  - Searchable, sortable Fabric Kit `DataTable` with right-click `ContextMenu`, quick-inspect `Drawer`, and `Sheet` creation flow (`RadioGroup`, `Select`, `GooSlider`, `Switch`).
  - **Curated Checkpoint Composer:** Turn recent GitHub PRs/commits and Vercel previews into calm client updates with 1-click Approve / Request Changes.
  - **Proposal Studio:** Drag-to-reorder milestones (`SortableList`), edit scope/pricing, and email a passwordless portal link.
  - **Deliverables, Assets & Case Study Publisher:** Tactile `Folder` + `Scrubber` for client/internal assets, `Zipper` to unlock & publish case studies, and strict project-scoped collaborator RBAC.
- **Two-Way Calendar & Focused Client Gmail (`/hq/calendar`, `/hq/comms`):**
  - Range `Calendar` filter, `DatePicker`, searchable `Combobox`, and `HoldToDelete` on events.
  - Project-matched client email threads with inline replies powered by encrypted per-user Google OAuth tokens.
- **Analytics (`/hq/analytics`):** Live pipeline & communication health metrics, interactive `LineChart`, `Globe` timezone/region dial, and woven cloth founder `IdCard`.
- **Global Ergonomics:** Pure Fabric Kit light/dark theme switching via the top-right `PullCord`, `⌘K` `CommandMenu`, `Toaster`, and `TooltipProvider`.

### 3. Passwordless Magic-Link Client Portal (`/portal/[slug]`)
- Clients authenticate via single-use hashed magic links — no passwords to manage.
- Review proposals, sign directly on the Fabric Kit `Signature` pad to kick off onboarding, inspect live Vercel previews & embedded Figma frames, and submit **Approve** or **Request Changes** feedback (which converts into a GitHub Issue in one click).

---

## Tech Stack

| Layer | Technology |
| --- | --- |
| Framework | Next.js 16.5 (App Router, Turbopack), React 19, TypeScript |
| Styling & UI | Tailwind CSS v4, [Fabric Kit](https://fabrickit.org), Lucide Icons |
| Database & ORM | Drizzle ORM, PostgreSQL (`agency_hq` schema on Supabase in prod, embedded PGlite locally) |
| Auth & Security | Scrypt password hashing, AES-256-GCM encrypted OAuth tokens, HMAC-verified webhooks, project-scoped RBAC |
| Email | Resend (with automatic `/hq/outbox` fallback in local dev) |
| Integrations | GitHub REST & Webhooks, Vercel Deployments, Figma Embeds, Notion Links, Google Calendar & Gmail OAuth2 |
| Testing | Vitest integration suite (Milestones 1–4 end-to-end) |

---

## Project Structure

```text
src/
├── app/
│   ├── (public)/          # Public showroom (/), case studies (/work/[slug]), /inquire, /privacy, /terms
│   ├── (hq)/hq/           # Private back office: home, search, projects, calendar, comms, leads, outbox, analytics
│   ├── (portal)/portal/   # Passwordless client portal (/portal/[slug])
│   └── api/               # Auth, magic links, Google OAuth, GitHub/Vercel webhooks & sync endpoints
├── components/
│   ├── fabricui/          # Installed Fabric Kit React components & CSS
│   └── *.tsx              # HQ shell, home board, tool connect sheet, composers, workspaces
├── db/                    # Isolated `agency_hq` Drizzle schema, PGlite/Postgres client, seed data
└── lib/                   # Auth, crypto, workflows, AI drafters, and external integrations
tests/                     # Vitest end-to-end integration tests (milestone1–4)
```

---

## Local Development

### 1. Install dependencies
```bash
npm install
```

### 2. Configure environment variables
Create a `.env.local` file in the project root. In local mode, Agency HQ boots automatically using embedded PGlite if `DATABASE_URL` is omitted.

| Variable | Required | Description |
| --- | --- | --- |
| `AUTH_SECRET` | Yes (prod) | 32+ char secret for signing sessions and encrypting OAuth tokens |
| `HQ_ADMIN_EMAIL` | Yes | Founder login email |
| `HQ_ADMIN_PASSWORD` | Yes | Founder login password |
| `NEXT_PUBLIC_APP_URL` | Yes (prod) | Public base URL (e.g. `https://agency-hq-xi.vercel.app`) |
| `NEXT_PUBLIC_BRAND_NAME` | Optional | Studio brand name displayed across HQ & showroom |
| `DATABASE_URL` / `AGENCY_HQ_POSTGRES_URL` | Prod | PostgreSQL connection string (uses isolated `agency_hq` schema) |
| `RESEND_API_KEY` | Optional | Sends live transactional emails; omitted logs to `/hq/outbox` |
| `GOOGLE_CLIENT_ID` & `GOOGLE_CLIENT_SECRET` | Optional | Single Google OAuth Web App enabling 1-click Google sign-in for all team members |
| `GITHUB_TOKEN` | Optional | Enables syncing private GitHub repos & 1-click GitHub Issue creation |
| `GITHUB_WEBHOOK_SECRET` | Optional | HMAC signature verification for `/api/webhooks/github` |
| `VERCEL_TOKEN` | Optional | Lists deployments and enables 1-click redeploy/promote |
| `NOTION_TOKEN` | Optional | Enables live Notion page search inside Connect Tools (`/api/integrations/notion/search`) |

### 3. Run the dev server
```bash
npm run dev
```
Open [http://localhost:3000](http://localhost:3000) for the Public Showroom or [http://localhost:3000/hq](http://localhost:3000/hq) for Studio HQ.

---

## Scripts & Verification

```bash
npm run typecheck   # TypeScript strict check
npm run build       # Production Next.js build
npm test            # Run all Vitest integration suites (Milestones 1–4)
```

---

## Deployment

Deployed on **Vercel** with **Supabase Postgres** (`agency_hq` schema) and **Resend**. Push to `main` to deploy updates automatically.
