# Qisma (قِسمة) MVP — Session Handoff (2026-12-08)

## 1. Repository & Current State
- **Workspace:** `f:\projects\Qesma\qesma-dev`
- **Active Branch:** `feat/catalog` (branched from `master` at `c575320`)
- **Authoritative Docs & Artifacts (read these directly — not duplicated here):**
  - MVP Scope & Deferred V2 Rules: [`qisma-mvp.md`](file:///f:/projects/Qesma/qesma-dev/qisma-mvp.md)
  - Git Workflow, Folder Boundaries & PR DoD: [`AGENTS.md`](file:///f:/projects/Qesma/qesma-dev/AGENTS.md)
  - Locked Design Context: [`.impeccable.md`](file:///f:/projects/Qesma/qesma-dev/.impeccable.md)
  - Brand Kit Tokens & SVGs: [`public/brand-kit/Qisma-brand-kit/qisma.css`](file:///f:/projects/Qesma/qesma-dev/public/brand-kit/Qisma-brand-kit/qisma.css)
  - Verified Prototypes Walkthrough & Screenshots: [`walkthrough.md`](file:///C:/Users/User/.gemini/antigravity/brain/6a7fd28b-8599-4dab-9ea5-b561723381d2/walkthrough.md)
- **Related Subagent Conversations:**
  - [Visual Assets Orchestrator](conversation://d70c3ef6-68eb-4140-9e33-dc446e58b04a) (generated 3D frosted-glass assets + Home V2 integration)
  - [Checkout Experience Orchestrator](conversation://7133bb35-03fc-4a75-ad61-b3bcf7d9727f) (Checkout prototype + browser QA)

## 2. Settled User Decisions
- **Two-Phase Strategy:** Validate standalone HTML/CSS/JS buyer-flow prototypes first, then port 1:1 into Next.js 16 + Drizzle PostgreSQL in single-feature PRs (`AGENTS.md`).
- **Approved Visual Direction (Variant 2):**
  - **Style:** Calm Fintech Glassmorphism UI on Near-White Pearl canvas (`#F8FAF9` / `#FFFFFF` Light default; `#0A1014` Obsidian Dark mode) defined in `tokens-v2.css`.
  - **Color & Contrast:** Deep Jade `#093D38` primary CTAs, Smart Emerald `#00B982` savings/trust signals, and 4-level typographic hierarchy (`#0F172A`, `#475569`, `#64748B`, `#94A3B8`) with authentic inline SVG service icons.
  - **Typography:** `Readex Pro` (Arabic UI) + `Instrument Sans` (English names & `tabular-nums` EGP pricing).
  - **Ergonomics:** Modern Floating Glass Pill Navbar + Mobile-First (`390x844`) Floating Glass Bottom Dock + Slide-Up Bottom Sheet.
- **Seed Catalog Scope:** 7 plans (4 Family: YouTube Premium, Spotify Premium, Google One 2TB, Shahid VIP; 3 AI: Claude Team, ChatGPT Business, Cursor Teams with `3 أيام` / `7 أيام` / `شهري` tiers).
- **Phase 2 Technical Stack:**
  - PostgreSQL via Drizzle (`plans` + `plan_tiers` + migration + idempotent seed) with Next.js 16 `'use cache'` + `cacheLife` + `cacheTag('catalog')` (`next.config.ts` already enables `cacheComponents: true` & `partialPrefetching: true`).
  - `components.json` uses `"style": "base-nova"` (`@base-ui/react`, NOT Radix UI) and currently has `"rtl": false`.

## 3. Current Working Tree State & Pitfalls to Resolve First
- **Prototypes Relocated by User:** Files originally created under `prototypes/` were moved by the user to `src/app/prototypes/` (leaving `prototypes/home.html`, `prototypes/home.css`, `prototypes/tokens.css` staged as `new file` in git index while deleted in the working tree).
  - *Pitfall 1:* Inside `src/app/prototypes/*.html`, brand logo/favicon paths still point to `../public/brand-kit/...` (written for root `prototypes/`). Either move `prototypes/` back to the repo root or update paths to `../../../public/brand-kit/...`, and ensure throwaway prototype HTML/CSS files do not remain inside `src/app/` when preparing the production `feat/catalog` PR.
  - *Pitfall 2:* Clean up the stale staged deletions in git index (`git reset`) before committing `feat/catalog`.
- **Port Change:** `package.json` was modified in working tree so `dev` and `start` run on `-p 4827`.
- **Plugin / MCP State:**
  - Kling AI account currently has `0.0` remaining credits (existing 3D frosted-glass assets were generated with the built-in image generator instead).
  - Mobbin MCP requires a paid plan (`search_screens` refused without a paid tier).
  - Figma and Vercel MCP servers are not signed in.

## 4. Next Steps (Confirm with User Before Coding)
Ask the user which path to take next:
1. **Option A (Complete Buyer Prototype Flow):** Create `tracking.html` (Feature #4 visual prototype: order timeline `قيد المراجعة` → `تم إرسال الدعوة` → `نشط`, expiry countdown, WhatsApp CTA) and wire `checkout.html` confirmation CTA to it before starting Next.js/Drizzle coding.
2. **Option B (Start Phase 2 Implementation on `feat/catalog`):** Build `src/db/schema.ts` (`plans`, `plan_tiers`), Drizzle migration & seed, configure RTL Arabic + `Readex Pro` / `Instrument Sans` in `src/app/layout.tsx`, port `tokens-v2.css` into `src/app/globals.css`, and build `src/features/catalog/` + `src/app/page.tsx` matching Variant 2.

## 5. Suggested Skills for Next Session
Invoke via the Skill tool as needed:
- `writing-plans` — plan Phase 2 tasks before editing `src/` or `src/db/`.
- `drizzle-orm-patterns` — design `plans` & `plan_tiers` schema, relations, migrations, and seed script.
- `nextjs-app-router-patterns` — plus read `node_modules/next/dist/docs/01-app/01-getting-started/08-caching.md` for Next.js 16 `cacheComponents: true` & `'use cache'`.
- `frontend-design`, `shadcn-ui`, `adapt`, `polish` — port Variant 2 tokens/components accurately using `@base-ui/react` (`base-nova`).
- `verification-before-completion` — verify `npm run lint`, `npx tsc --noEmit`, `npm run build`, and browser QA before finalizing the PR.
