# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

---

## Project Purpose

Internal dashboard for monitoring and managing Zoho ↔ Senitron integration workflows. Not a public app — all routes require authentication. Users are created by an admin via the Supabase dashboard; there is no self-signup.

---

## Commands

```bash
npm run dev        # start dev server
npm run build      # production build
npm run lint       # ESLint
npx tsc --noEmit   # type-check without building
```

No test runner is configured yet.

---

## Architecture

**Stack:** Next.js 16 App Router · TypeScript (strict) · Supabase (auth, PostgreSQL, storage) · Tailwind CSS v4 · Vercel

**Do not use:** Prisma, Auth.js/NextAuth, or any separate backend service.

### Supabase client pattern

There are three Supabase clients — use the right one for the context:

| File | Use when |
|---|---|
| `lib/supabase/server.ts` | Server Components, Route Handlers, Server Actions |
| `lib/supabase/client.ts` | Client Components (`"use client"`) |
| `lib/supabase/middleware.ts` | `middleware.ts` only — refreshes session cookies |

The server client reads/writes cookies via `next/headers`. The middleware client must be the **only** Supabase call in the middleware chain — do not add other `supabase.*` calls before returning `supabaseResponse`.

### Auth flow

1. `middleware.ts` runs `updateSession()` on every request (excluding static assets).
2. Unauthenticated requests to non-`/login` routes are redirected to `/login?next=<path>`.
3. Authenticated requests to `/login` are redirected to `/dashboard`.
4. `app/(dashboard)/layout.tsx` performs a second server-side session check as a defence-in-depth guard.
5. Login uses `supabase.auth.signInWithPassword()` in the browser client (`features/auth/LoginForm.tsx`).
6. Sign-out uses `supabase.auth.signOut()` in the browser client (`features/auth/SignOutButton.tsx`), then calls `router.refresh()` to invalidate the server cache.

### Route groups

- `app/(auth)/` — unauthenticated pages (login)
- `app/(dashboard)/` — all protected pages; layout enforces session

### Feature modules

Logic and UI for a feature live together in `features/<name>/`. Pages in `app/` stay thin and import from `features/`. Reusable UI with no feature dependency goes in `components/`.

---

## Environment Variables

```
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
```

Both are required at build time and runtime. Copy `.env.example` to `.env` to get started.

---

## Database

All tables were restored from the legacy Django/PostgreSQL system. **Do not create new tables blindly — inspect the existing schema first.**

Full schema reference: `docs/database.md`

### Table naming convention

All business tables use Django's naming pattern: `{app_label}_{modelname}`

| Prefix | Module |
|---|---|
| `api_zoho_` | Zoho Inventory data |
| `api_senitron_` | Senitron RFID data |
| `django_*` / `auth_*` | Legacy Django infrastructure — never query these |

### TypeScript types

All table types are defined in `types/database.ts`. Import from there — do not inline types.
Table name constants are in `DB_TABLES` — use these instead of string literals.

### Data access layer

Server-side read functions live in `lib/data/`:

| File | Covers |
|---|---|
| `lib/data/zoho.ts` | `api_zoho_zohoinventoryitem`, sales orders, SKU track |
| `lib/data/senitron.ts` | `api_senitron_senitronitem`, assets, logs, timeline |
| `lib/data/sync.ts` | `api_zoho_jobsupdatingtimes`, `api_zoho_manualupdatingjobs` |

Always use these functions from Server Components. Never query Supabase directly in page files.

### Key join

Zoho and Senitron items are linked by:
```
api_zoho_zohoinventoryitem.item_id = api_senitron_senitronitem.item_number
```

### Legacy auth tables

`api_zoho_loginuser` and all `auth_*` / `django_*` tables are legacy infrastructure.
Do not use them in new code. Authentication is handled by Supabase Auth.

---

## Key Constraints

- Every protected page must call `supabase.auth.getUser()` server-side before rendering — never trust client-side session state alone.
- Files/blobs go to Supabase Storage, never the database.
- Validate all external input with Zod.
