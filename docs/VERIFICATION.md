# Verification · 3 December 2026

## Inventory

- GitHub `alaoewashere/wafa` was empty (`size: 0`, no HEAD from `git ls-remote`). Workspace contained instructions and reference assets, no package manifest, app, lockfile, tests, or migrations. Local branch: `codex/wafa-web`.
- Read AGENTS.md, WAFA_BUILD_REQUEST.md and PLAN.md in full. Opened all ten actual JPEG references, inspected the three SVG sources and actual WebP mascot. No folder was missing; dashboard directory contains a doubled space.
- Hosted SQL inventory found no tables in public/private/supabase_migrations before this build. Existing platform function `public.rls_auto_enable()` was retained and its unnecessary direct execute grants were revoked.
- Supabase target is exactly `kccvhdgmvvtkkflffjje`. User explicitly approved applying to this development project's primary branch. Both migration versions were applied and recorded.

## Typecheck

`npm run typecheck` — passed with strict TypeScript.

## Automated tests

`npm run test` — 24 passed across three files:

- Real migration in PGlite: verified/idempotent setup, returning tenant visibility, unverified/signed-out rejection, two-tenant RLS, direct-write denial, scoped foreign keys, anonymous restrictions, name-only join/replay, separate QR capabilities, non-mutating QR reads, stamp replay/stale version, cooldown boundary, override reason/cap/audit, undo/expiry/cooldown restoration, redemption replay and immutability.
- Simultaneously submitted stamp requests: exactly one accepted for a shared expected version. PGlite serializes through one embedded connection, so this is **not** a hosted multi-connection load test.
- Auth action tests use mocked provider responses: invalid password, verification required, verified returning account, unverified user, confirmation-disabled fail-closed behavior, safe scan return URL.
- Workspace-zone midnight, DST and undo-adjusted seven-day counts.

`npm run test:e2e` — 5 Playwright HTTP tests passed against the local running app. Initial failures exposed streamed redirects/404 statuses; moved auth redirects to proxy and scoped the loading boundary to dashboard, then all passed. These tests do not simulate reading a verification email or using a physical camera.

`node --env-file=.env.local scripts/check-hosted.mjs` — 8 hosted checks passed. Anonymous access to all five public tables denied; invalid read card returns null; anonymous scan denied; real Supabase Auth rejects invalid credentials. No email was sent and no account created by this script.

`tests/remote-verification.sql` — executed in the signed-in Supabase SQL Editor. All assertions passed for verified idempotent setup, two-tenant isolation, name-only join, stamp, replay, undo and RLS. Synthetic auth users, shops and customers were created inside a transaction and rolled back. Final SQL result explicitly reported PASS.

## Production build

`npm run build` — passed. Next.js 16.5.0, React 19.3.1, npm lockfile pinned. Production smoke check with `npm run start -- --port 3001`: `/login` returned 200 and `/visual-check/overview` returned 404.

## Visual checks

30 screenshots saved: eight dashboard screens plus sign-in/setup at 1360, 390 and 320px. See `screenshots/`. Full-page images use synthetic component fixtures; live screens contain only database data.

No document-level horizontal overflow across all 20 mobile/narrow screen checks. Setup AR/EN toggle preserved entered English shop name. Results: `visual-checks.json`.

Compared implemented desktop screens against supplied references. Adjusted sidebar logo alignment, hero spacing, mascot scale and LTR swatch labels. Intentional differences: real auth copy/actions replace demo controls; settings include both names and time zone; customer details include cooldown/undo controls; mobile uses horizontal reachable navigation with a visible sign-out control. Screenshot extension overlays are browser UI, not app components. This is a close implementation, not a claim of pixel-exact parity.

## Supabase configuration and advisors

- `codex mcp add supabase --url ...` succeeded; `codex mcp login supabase` completed OAuth in Chrome. `codex mcp list` showed OAuth authentication. `/mcp` is an interactive Codex command, not a shell command; the CLI status was used to verify it.
- Existing connected tool still lacked Wafa organization access; used the signed-in project UI. No existing Supabase CLI login/account was replaced.
- Email provider/signups/confirmation enabled; anonymous sign-in disabled. Added `http://localhost:3000/auth/callback**` to redirect URLs. Site URL remains localhost:3000.
- Security Advisor after hardening: **0 errors, 0 warnings, 2 informational notes** for RLS enabled without policies on `private.customer_tokens` and `private.rate_limits`. This is intentional deny-by-default: no direct table grants; narrow private definer helpers own access. Health Advisor: 0 errors, 0 warnings.
- Migration history shows `20261203021210 wafa_core` and `20261203022823 harden_platform_trigger`.

## Still unverified / needed for pilot

- Real mailbox delivery and the complete verified-user browser journey; provider decisions are tested with mocks, and invalid credentials are tested against live Auth. No real account's password was entered or changed.
- Physical iPhone/Android camera → default browser → stamp and second-phone refreshed card.
- Multi-connection hosted concurrency/load, network interruption retries and a longer-running pilot.
- Public SMTP sender, stable HTTPS origin and approved hosting/deployment.
- Apple Wallet physical-device install and update delivery are tracked in the separate Wallet rollout; this feature only reads current pass registrations and does not retest APNs delivery.
- Larger-scale reports should use database aggregation/pagination rather than loading all tenant history; current loader pages through all rows to avoid silently incorrect 1,000-row totals.
- Add per-IP abuse protection before a public pilot; current join limit is persistent but shop-wide.

The initial build report above captured its then-current deployment state. No remote database reset or certificate/private-key export was performed.

## Customer reviews and shop link · 3 December 2026

- Added `supabase/migrations/20261203162915_customer_reviews.sql`: HTTPS Google Maps URL storage, one Wafa review per customer card, first unique map-link opens, owner-scoped summary RPCs, and restricted row reads. The migration was applied through the signed-in Supabase SQL Editor after the connector denied access. A follow-up SQL query returned `public.customer_reviews`; the complete dashboard flow will be checked after deployment.
- Added the card language chooser and review / thank-you sequence in Arabic, English and Turkish. The selected customer-card language is stored independently from the barber's dashboard setting. Review submissions disclose who can read the feedback. The Google Maps link can be opened after any rating or skipped rating.
- Added the owner settings field and dashboard metrics for mean Wafa rating, unique Google Maps link opens, current customers with Wallet registrations, and the latest Wafa responses. Maps opens are not counted as published Google reviews; Wallet totals count distinct customers rather than device installations.
- `npm run typecheck`, `npm test` (34 tests), `npm run test:e2e` (6 tests), and `npm run build` passed after implementation.

- GitHub push to `codex/wafa-web` completed at `9a2c574`; Vercel production status succeeded. Production `/dashboard/settings` displayed the Google Maps URL field, and `/dashboard` displayed real review, map-open and Wallet-registration totals from Supabase. The current shop has no saved map URL, reviews or map opens yet, and currently has zero Wallet registrations in this database.
