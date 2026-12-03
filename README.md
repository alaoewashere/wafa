# وفا · Wafa

Arabic-first, tenant-isolated barbershop loyalty app. Next.js App Router, strict TypeScript, Tailwind, Radix UI dialogs, Supabase Auth/Postgres. The supplied Wafa cat and wordmarks are used without redrawing them.

## Current scope

- One email/password entry, verified email onboarding, ordered bilingual workspace setup, server-resolved memberships and returning-user routing.
- Overview, customers/search/reward filter, customer details, rewards with confirmation, permanent join QR and printable poster, reports, owner settings, downloadable brand kit.
- Name-only joining, optional phone, read-only browser card, separate staff-scanned QR. GET requests never add stamps.
- Transactional stamp/override/undo/redeem RPCs: row locking, optimistic version, idempotency key, 5/5 cap, 48-hour default cooldown, reason for override, latest-action undo for 60 seconds, append-only audit events.
- Workspace-zone day grouping. Undo removes its original stamp from report counts.
- Arabic RTL desktop layout and mobile navigation, including mobile sign-out. AR/EN switch in both auth forms preserves input.

Apple and Google Wallet buttons are deliberately absent until real issuance is available. No claim of a verified Wallet pass or production rollout is made.

## Run locally

This build was checked on Node 26.7.0. Use the committed npm lockfile.

```sh
npm ci
cp .env.example .env.local
# Fill only the publishable Supabase URL/key and your app origin.
npm run dev
```

Open `http://localhost:3000/login`. This workspace already has a gitignored `.env.local` targeting the approved Wafa development project `kccvhdgmvvtkkflffjje`. It contains no service-role credentials. Do not copy unrelated project's credentials.

Email confirmation must stay enabled. Supabase Site URL is `http://localhost:3000`; `http://localhost:3000/auth/callback**` is in its development redirect allowlist. Sign in and click the verification email **in the same browser** so the PKCE verifier cookie is present. New users cannot reach setup before verification. An incorrect existing password never creates a shop or attaches another account.

Default Supabase email delivery is limited; before a public pilot configure a verified SMTP provider and test delivery to non-team addresses. No real verification email was sent in this build session.

## Database and migration status

The repository was empty. Initial audit found no public/private application tables or migration history in the specified project. The user explicitly approved applying these migrations to its primary branch despite Supabase's `PRODUCTION` label:

1. `supabase/migrations/20261203021210_wafa_core.sql`
2. `supabase/migrations/20261203022823_harden_platform_trigger.sql`

Applied using the signed-in Supabase SQL Editor because the connector loaded in this chat lacked access to the Wafa organization. The new project-scoped Codex MCP server was added and OAuth login succeeded. A fresh Codex session can load its tools. The separate Supabase CLI account was left unchanged.

For another explicitly approved development database, inspect existing objects first, then use the authenticated Supabase CLI:

```sh
supabase link --project-ref YOUR_APPROVED_DEV_REF
supabase migration list
supabase db push --dry-run
supabase db push
```

Do not reset a remote database. Do not re-run the initial SQL against the existing Wafa tables. The bootstrap bookkeeping is in `scripts/record-applied-migrations.sql`; it records already-applied versions, not application data. Future schema changes must be new migrations. For rollback, take a backup and prepare a reviewed forward fix; there is intentionally no destructive down/reset script that deletes customer history.

Private helper functions have fixed search paths and explicit execute grants; authenticated mutations call `private.verified()` and membership checks. Anonymous access is limited to public shop identity, joining, and a single 256-bit bearer card. The private schema must **not** be added to the PostgREST exposed-schema list. Read-card and stamp-token hashes are separate; the stamp token is kept in a private table to render the QR for an authorized card holder. No anonymous customer/phone listing or direct progress writes are granted.

Supabase Auth handles provider rate limits. Joining has a database-backed per-shop limit of 100/hour. For a larger pilot, add a trusted server-side per-IP limiter/CAPTCHA; the current global shop limit can be exhausted by abuse. Hosting logs and analytics must redact `/card/*` and `/s/*` path segments. Incoming Next development request logging is disabled, and token pages use `no-store` and `no-referrer`.

## Checks

```sh
npm run typecheck
npm run test
# Start npm run dev in another terminal, then:
npm run test:e2e
node --env-file=.env.local scripts/check-hosted.mjs
npm run build
npm run start
```

- Vitest executes the actual migration in PGlite, including two verified tenants and an unverified account. Auth-action tests mock provider responses and assert fail-closed routing. Time-zone tests cover midnight, DST and compensating undo.
- Playwright HTTP integration tests cover auth redirects, scan return paths, invalid capabilities, auth form structure and privacy headers. They do not replace a real-browser email verification test.
- `tests/remote-verification.sql` exercises actual hosted SQL roles with synthetic users/shops inside a transaction and rolls everything back. Run only on the approved development project.
- `scripts/check-hosted.mjs` uses only the publishable key, denies anonymous data access, checks invalid capabilities, and tests real provider rejection of invalid credentials. It creates no accounts and sends no email.
- Concurrent submission is tested against the embedded engine's serialized connection. A multi-connection hosted load/race test and physical-device camera flow are still required before pilot sign-off.

See `docs/VERIFICATION.md` and the screenshots for exact observed results and remaining checks.

## Visual comparison

All actual reference JPEGs were inspected from `how the  wafa dashboard should be/` (two spaces after “the”). Source SVGs and `wafa brand/wafa-cat (1).webp` were inspected. The source folders remain untouched.

```sh
WAFA_VISUAL_TEST=1 npm run dev
```

Open `/visual-check/overview`, `customers`, `details`, `rewards`, `qr`, `reports`, `settings`, `brand`, `login`, or `setup`. This is a synthetic component-rendering harness, **not an authentication bypass**: it requires development mode, an explicit flag, and a `localhost:<port>` Host. Production always returns 404. Its controls still call real authenticated actions; fixtures cannot grant access.

Screenshots are in `docs/screenshots/` at 1360, 390 and 320px. The source screenshots' preview-only controls and fake counts do not appear in live screens. Identity/time-zone settings add the fields required by PLAN. Auth removes the prototype's back-to-preview and demo text. The font is bundled Noto Sans Arabic (OFL license in the installed font package). Screenshot captures may show the user's browser extension overlay, which is not part of Wafa.

## Two-phone checklist

Use a single reachable origin throughout sign-in and QR flows. `localhost` on a phone points to that phone, not the development Mac.

1. For a LAN-only test, keep both phones and Mac on the same Wi-Fi. Set `APP_URL` to the Mac's reachable LAN origin, restart Next, and add that exact callback origin to Supabase's development redirect allowlist. Start the entire auth flow on that origin. Clipboard APIs may be unavailable over LAN HTTP; copy fallback displays the link. For a pilot, use an explicitly approved HTTPS preview deployment instead.
2. On the barber's iPhone, sign in using Safari, verify email, create the workspace once (English name, Arabic name, branch, time zone), and open Shop QR.
3. On the customer's phone, scan the shop QR, enter only a name, and save the resulting browser card. Confirm the counter is 0/5 and a different personal QR appears.
4. Scan the personal QR with the barber's normal camera. It must open the result screen. Opening it adds nothing. Tap **أضف ختم** once: 1/5. Refresh the customer card to see the new count.
5. Retry or rapidly tap: no extra stamp. A second new stamp within 48 hours shows cooldown. Explicitly override with a reason, then undo within 60 seconds and confirm count/cooldown restoration.
6. Reach 5/5 using deliberate overrides for the test; a sixth stamp is rejected. Confirm redemption: 0/5. Retrying redemption cannot apply twice.
7. Sign into a separate test shop on the second staff browser. The first shop's personal QR must deny access; listing first-shop customers must be impossible. Sign out and repeat the scan: login is required with return path preserved.
8. Check activity and seven-day counts around the selected zone's midnight. Test undo after 60 seconds, stale tabs, and poor-network retries.

## Wallet and release access still needed

An active Apple Developer membership and a `Barber` Pass Type ID certificate were visible in Chrome. No private key was opened, exported, or committed. Wafa still needs a deliberately configured Pass Type ID/certificate/private key through a secret manager, a stable HTTPS web-service origin, signing/update implementation and physical-iPhone verification. Google issuer access is not configured or verified. These do not block the browser card.

No deployment, default-branch push, certificate change, production reset, or marketing message was performed. The local branch is `codex/wafa-web`; GitHub was an empty repository when audited. Establishing its first remote branch needs an explicit bootstrap decision because GitHub can make that branch the default.

## References used

- [Supabase SSR client guidance](https://supabase.com/docs/guides/auth/server-side/creating-a-client?queryGroups=framework&framework=nextjs)
- [Supabase RLS guidance](https://supabase.com/docs/guides/database/postgres/row-level-security)
- [Supabase changelog](https://supabase.com/changelog.md)
