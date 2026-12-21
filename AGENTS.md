<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

## Project Scope & MVP Boundaries

- **Authoritative MVP Spec:** Follow `docs/mvp-21-12-2026.md` for all MVP deliverables and priorities (P2P Escrow, Invite-Based Family Plans only, Google OAuth, 30-day Escrow with dual Auto-Cancel/Auto-Confirm timers, manual KYC on first withdrawal, manual InstaPay/e-wallet receipt verification).
- **Operational Timer Rules (Auto-Cancel + Auto-Confirm):**
  - `PAID_WAITING_INVITE`: 24-hour Owner SLA; auto-cancels and refunds subscriber if owner does not send invite.
  - `INVITE_SENT`: 48-hour confirmation window; auto-confirms to `ACTIVE` and starts the 30-day Escrow timer if subscriber neither confirms nor disputes.
  - `ACTIVE`: 30 days; releases funds from `PENDING` to `AVAILABLE` in owner's wallet.
  - `DISPUTED`: freezes Escrow timer pending owner response (24h) and admin resolution.
- **Auth Rule:** Google OAuth only. Keep account email separate from invite email (pre-filled with Google email in checkout, editable for `@icloud.com` / `@outlook.com`).
- **No Deferred V2 Features:** Do **not** build features explicitly deferred to V2 in `docs/mvp-21-12-2026.md` (password-based plans like Netflix/Shahid, encrypted password vaults, temporary AI rentals, WhatsApp Business API / automated OTP, automated payouts, crowdfunding, or auto-replacement).

## Git Workflow, Branching & PR Rules

- **Protected Main Branch:** Never commit directly to `main` or `master`. Every feature, bug fix, or chore must be developed on a dedicated branch and merged via Pull Request (PR).
- **Branch Naming Convention:**
  - `feat/<feature-name>` — new features (e.g., `feat/catalog`, `feat/checkout-flow`, `feat/admin-dashboard`).
  - `fix/<bug-name>` — bug fixes.
  - `chore/<task-name>` — project setup, tooling, config, and chores (e.g., `chore/workflow-and-structure`).
  - `refactor/<scope>` — code refactoring without behavior changes.
- **Single-Feature Scope:** Keep each branch and PR focused on a single cohesive feature or task (a vertical slice) so reviews stay fast and isolated.
- **Commit Messages:** Use Conventional Commits (`feat:`, `fix:`, `chore:`, `refactor:`, `docs:`, `test:`).
- **PR Definition of Done:**
  - `npm run lint`, `npx tsc --noEmit`, and `npm run build` pass cleanly.
  - PR description follows `.github/pull_request_template.md`.
  - Any changes to `src/db/schema.ts` include the corresponding Drizzle migration files.

## Architecture — Feature-Based Folder Structure

The codebase under `src/` follows a feature-based modular architecture:

```text
src/
├── app/                     # Thin Next.js App Router routes, layouts, and API route handlers only
├── features/                # Self-contained business feature modules
│   ├── catalog/             # Subscription catalog & pricing display
│   ├── orders/              # Checkout flow, manual payment details, receipt upload
│   ├── tracking/            # Order tracking & subscriber subscriptions view
│   ├── admin/               # Admin dashboard (orders, owner listings review, disputes, KYC & withdrawals)
│   ├── owner-listings/      # Owner family plan listings ("شارك باقتك واكسب")
│   └── analytics/           # Basic funnel event tracking
├── components/
│   ├── ui/                  # shadcn/ui primitives
│   └── shared/              # Truly shared cross-feature UI components
├── db/                      # Centralized Drizzle ORM client, schema, and seed scripts
└── lib/                     # Shared utilities, integrations, env helpers, formatters
```

### Feature Module Layout & Boundary Rules

Inside each `src/features/<feature>/` folder, create only the files the feature actually needs:
- `components/` — feature-specific UI components
- `actions.ts` — Server Actions (`"use server"`)
- `queries.ts` — database reads / data fetchers
- `schemas.ts` — Zod validation schemas
- `types.ts` — feature-scoped TypeScript types

**Boundary Rules:**
1. **Keep `src/app/` thin:** Route files (`page.tsx`, `layout.tsx`) should compose feature components and call feature queries, without embedding business logic.
2. **Avoid cross-feature spaghetti imports:** Features must not deeply import internals from other features. Move code needed by multiple features into `src/components/shared/`, `src/lib/`, or `src/db/`.
3. **Centralize the database layer:** Keep Drizzle schema definitions, relations, and migrations centralized in `src/db/`.
