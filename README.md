# Agency HQ

A unified **Personal & Agency Operating System** built around a zero-friction **Build-in-the-Loop** client feedback workflow.

## Stack

- **Framework:** Next.js 16 (App Router) + TypeScript
- **Styling:** Tailwind CSS v4 + Lucide Icons
- **Database:** PostgreSQL + Drizzle ORM (auto-runs embedded PGlite locally when `DATABASE_URL` is unset; connects directly to Supabase, Neon, or any Postgres instance when `DATABASE_URL` is set)
- **Email:** Resend (falls back to HQ's built-in **Email Outbox** at `/hq/outbox` in local dev)
- **AI Drafting:** Vercel AI SDK 7 (`generateText` + `Output.object()`) via Vercel AI Gateway with structured local fallback

## Surfaces

| Route | Audience | Purpose |
| :--- | :--- | :--- |
| `/`, `/work/[slug]`, `/inquire` | Public | Editorial Studio Showroom, live Case Studies, Collaborators, and Lead Capture Form |
| `/hq`, `/hq/projects`, `/hq/leads`, `/hq/outbox` | Founder & Collaborators | Command Center, Stale-Client Radar, unified Client + Internal Projects, Proposal Studio, and Email Outbox |
| `/portal/[slug]` | Clients (Magic Link) | Passwordless Client Portal with 1-click Proposal acceptance, onboarding checklists, and published Checkpoints |
| `/login` | All | Dual-mode Founder/Team password sign-in & Client passwordless Magic Link request |

## Local Quickstart

```bash
npm install
npm run dev
```

Open `http://localhost:3000`:

1. **Public Showroom & Lead Capture:** Visit `/` and `/inquire` to submit a project inquiry.
2. **Founder HQ:** Sign in at `/login?next=/hq` using the local seed account (`founder@studiohq.dev` / `hq-admin-dev`, customizable via `.env`).
3. **Proposal Review & Client Portal:** Open `/hq/leads` -> review and refine the drafted proposal -> click **Approve & Email to Client** -> open the generated magic link directly (or from `/hq/outbox`) to sign into `/portal/[slug]` and accept the proposal.

## Production Database & Environment

Copy `.env.example` to `.env.local` and configure:
- `DATABASE_URL` (Supabase or Neon Postgres connection string) + run `npm run db:migrate`
- `HQ_ADMIN_EMAIL` and `HQ_ADMIN_PASSWORD`
- `RESEND_API_KEY` and `EMAIL_FROM` for live client emails
- `AI_GATEWAY_API_KEY` (or Vercel OIDC) for AI-drafted proposals

## Commands

```bash
npm run dev          # Local dev server (embedded PGlite if DATABASE_URL unset)
npm run typecheck    # Strict TypeScript check
npm test             # Vitest end-to-end lifecycle tests
npm run build        # Production Next.js build
npm run db:generate  # Generate Drizzle SQL migrations
npm run db:migrate   # Apply migrations to remote Postgres
npm run db:seed      # Seed founder account & sample projects
```
