# Wafa (وفا): build specification for Codex

## 1. Product and source of truth

Wafa replaces paper stamp cards for barbers. A customer scans a shop's permanent join QR, enters their name (phone is optional), and gets a digital loyalty card without installing an app or creating a password. The barber scans the customer's personal QR with the phone's normal camera, opens the result screen and can stamp without navigating the dashboard. Every five qualifying paid visits earns one free haircut; redeeming it starts the next cycle. The first shop is in Türkiye, serves Arabic-speaking customers and uses an iPhone. The same app serves multiple independent shops and branches from day one.



The approved visual reference is the latest Wafa prototype and the actual contents of `how the wafa dashboard should be/` and `wafa brand/`. The prototype proves layout and flow, not production authentication, data sharing, or Wallet behavior. Ignore superseded palettes, old logos and robot variants. Do not substitute a competitor's branding or a stock admin template.

## 2. Design implementation

- Display name: **وفا / Wafa**. Use the supplied 3D black cat loaf, half-lidded eyes, tiny ears and soft shadow: `wafa-cat (1).webp` or the identical `wafa-cat.webp`. Use `wafa-cat-icon.svg`, `wafa-cat-logo-dark.svg` on light surfaces, and `wafa-cat-logo-light.svg` on dark surfaces. Inspect the files before wiring variants. Preserve shapes, proportions and red wordmark dot. Derive PNGs from the SVG only where a platform needs them. Do not redraw or regenerate the mascot.
- Core tokens: canvas `#F2F2F2`; white surface `#FFFFFF`; text and dark card `#131313`; primary red `#E63D3A`; warm gray `#DAD9D4`; medium gray `#9D9C98`; borders `#E2E1DE`; secondary text `#55544F`. Red is for main actions and filled stamps; verify text contrast. Hairline borders, white cards, restrained shadows, roughly 20px card corners, generous negative space. Do not revert to black/gold, pine, or old stamp-ring branding.
- Arabic defaults to RTL with a clear Arabic font; reuse approved Wafa font assets if supplied and licensed. Otherwise choose the visually closest licensed Arabic font after comparing screenshots. Use CSS logical properties, keep English shop names, emails, time-zone identifiers, and numeric counters correctly directed; don't mirror the logo. Sign-in/setup language switch AR/EN must preserve typed fields. Keep translation keys structured for future Turkish support.
- Desktop: approximately 244px **right** sidebar at the reference desktop viewport, light top bar, white content cards on a gray canvas. Match nav order, typography, spacing, panel proportions and content hierarchy. At 390px and 320px, avoid horizontal overflow and keep navigation reachable; target at least 44px for touch controls. Respect reduced motion and keyboard/focus handling.
- Capture implemented pages at the reference desktop width (about 1360px) and at 390px, using synthetic data. Compare side by side with the actual reference images, fix meaningful differences and record any necessary deviations. Build the layout, not images of it.

### Screen and reference map

| Reference image or page | Match and implement |
| --- | --- |
| Wafa - Sign in | One centered white card (\~430px maximum), centered Wafa wordmark, small EN control at top-left in Arabic, right-aligned welcome and labels, email and password, full-width red action. No promotional side panel or large mascot, and no “جديد على وفا؟ أنشئ حساب محل” line or separate signup CTA. The prototype's back-to-preview control is preview-only. |
| Wafa - Workspace setup | One centered white card (\~460px), small cat mark at the top-right, RTL heading “خلّينا نجهّز محلك” and vertically stacked fields. In **this exact order**: 1) اسم محل الحلاقة بالإنكليزي; 2) اسم محل الحلاقة بالعربي; 3) اسم الفرع; 4) المنطقة الزمنية; then the full-width red “إنشاء مساحة العمل” / “Create workspace” button. All four are required. Use valid IANA zones, surface examples such as Europe/Istanbul and Asia/Baghdad, and allow the barber to confirm or change the suggested zone. No extra owner-name field or notification-language field in this form. |
| 01 - Overview | Warm-gray mascot hero; shop context and useful QR / demo-safe stamp entry actions; four stats (customers, stamps today, rewards ready, redeemed); recent activity; dark loyalty-card preview. |
| 02 - Customers | Search by name or optional phone, All / Reward Ready filters, add customer, per-customer stamp counts, clear empty state. |
| 03 - Customer Details | Loyalty progress, personal QR in a white inset, customer activity, authorized stamp/redeem actions and any cooldown explanation. |
| 04 - Rewards | Ready-to-redeem customers and explicit redemption confirmation. No automatic redemption. |
| 05 - Shop QR | Permanent join QR, copy link, print-friendly Arabic poster with shop/branch identity. This is not a stamp QR. |
| 06 - Reports and Activity | Recent events plus a seven-day stamps chart using the workspace's selected IANA time zone. Never use the viewer's zone to calculate “today.” |
| 07 - Shop Settings | Shop identity, branch information and cooldown. Keep existing saved values; changes require authorization. Display or allow edits to the saved bilingual names and time zone without redesigning the page. |
| 08 - Brand Kit | Actual downloadable cat wordmarks, icon and mascot, and the approved swatches. Distinguish global Wafa identity from each shop's branding. |
| Customer join/card and camera result | Use the same design system. Join needs only name plus optional phone and a clear privacy note. Card has name, 0–5 stamps, rule text and personal QR. Camera result prioritizes progress, outcome and the next action; no dashboard detour. |

## 3. Sign-in and first-use routing

Use **one authentication entry screen**, but do not emulate the insecure preview. Use the existing Supabase Auth setup if present. An existing verified user authenticates with a valid password; a person starting for the first time completes a verified email flow using the same entry screen, not a separate signup page. A mistyped password, unverified mailbox or an arbitrary typed email must never grant access, silently attach an account, or create a shop. Make responses safe against account enumeration and rate-limit requests. Where the provider uses email confirmation, explain the verification step and return the verified user to workspace setup; never assume that clicking Continue means authentication succeeded.



After a verified session is established, resolve memberships server-side: no workspace → setup; active membership → that workspace; multiple valid memberships → authorized selection or last active one. Guard routes and actions server-side. Save Arabic and English names separately, create workspace + owner membership + first branch + zone in one idempotent transaction, then redirect to the new workspace. Retrying or refreshing can't create duplicate shops. On returning sign-in, skip setup. Dev fixtures must be clearly isolated from real auth and never accepted by a deployed production app.

## 4. Architecture and data

- Next.js App Router + TypeScript; Tailwind and existing components; subtle motion only where useful. Postgres/Supabase is the source of truth; Vercel is the deployment target, not permission to deploy. Use preview/staging and generated DB types where supported. Review current official Supabase Auth, RLS and migration guidance for the installed versions before implementing.
- Adapt the real schema; conceptual tables: `shops` (bilingual names, unique slug, zone, program defaults); `shop_memberships` (user, shop, role); `branches`; `customers` (shop, optional branch, name, optional phone); customer token/loyalty state; append-only `stamp_events` (stamp/override/undo/redeem, actor, source, timestamp, idempotency key and reference to original event when applicable); revocable `barber_devices` and single-use `setup_links` if needed. Add Apple or Google tables only in their milestones.
- Scoped foreign keys and indexes must enforce tenant links; derive scope from trusted session and membership, never from a shop ID sent by the browser alone. Use RLS and least-privilege grants and test every access path with two tenants. Limit anonymous access to narrowly scoped server endpoints for join/card; never let a public caller list customers, see phones, edit progress or write directly to stamp tables.
- Use safe server-side validation, Origin/CSRF controls where appropriate, rate limiting, and no-store/no-referrer for tokenized pages. Store hashed bearer/device secrets where practical, redact tokens from logs and analytics, and keep sessions short enough for the risk and revocable. Store timestamps in UTC. Keep keys in configured development/hosting secrets and document placeholders in `.env.example`. Do not read, print, commit, or transfer private keys or production data when an example suffices.
- Suggested routes if the repo has no established equivalents: `/login`, `/onboarding/workspace`, `/dashboard` and scoped subroutes, `/j/[shopSlug]` for permanent shop join, `/card/[cardToken]` for read-only browser pass, and `/s/[stampToken]` for the customer's personal QR. Use HTTPS, route validation and opaque random tokens (at least 128 bits); separate read and stamp capabilities. A public URL must not expose a sequential customer ID or authorize increments by itself.

## 5. Loyalty and camera workflow

- Join QR is permanent per shop; joining records the customer and presents their card. Customer QR is unique and points to the camera-result route. Use the customer's ordinary phone browser; do not require an app.
- Barber signs in on the phone/browser that opens camera links. For optional device pairing, require a signed-in owner to generate a scoped one-time expiring link, explicit confirmation, and a revocable secure HttpOnly session. Opening a link alone must not consume it or change anything. On iPhone test Safari; on Android test the actual default browser that opens camera links.
- Opening or previewing a QR must never mutate data. A valid same-shop barber sees the customer progress and a single prominent “أضف ختم” action on that screen. Send a deliberate, authenticated, idempotent POST. An unauthenticated or wrong-shop visitor cannot stamp; expose only appropriate read-only card information or a generic access-denied state. Do not automatically stamp just because the page loaded.
- Default 48 hours (2880 minutes) between qualifying stamps **per customer**, configurable per shop. Show the next eligible time in the workspace zone. A permitted barber can explicitly override cooldown; record actor, reason or explicit override, and time. Do not allow overrides to ignore the five-stamp cap.
- Use a database transaction and row-level concurrency control for increment/override, undo and redeem. One qualifying visit cannot increment twice on rapid taps, retries, concurrency or repeated requests with the same idempotency key. At 5/5 hold until a barber explicitly redeems; redemption resets to 0 for the next paid visit, exactly once. Undo within 60 seconds of a qualifying stamp only if it is still the latest reversible action and no redemption superseded it; append a compensating event and restore cooldown correctly. Never delete the audit trail.
- Responsive camera result: big count, simple success/cooldown/reward/expired/unauthorized states, accessible feedback and optional vibration only where supported. Wallet delivery failures must not roll back an already-applied stamp. Queue or retry updates separately.

## 6. Wallet and later features

1. **Apple first.** Build the working web card regardless of certificates. Once usable Apple Developer credentials and Pass Type ID are supplied through a secret manager, implement signing and installation, then pass web service registrations, secure serial/auth-token checks, and provider update delivery. Verify platform requirements against official docs. Test on a physical iPhone: install, camera scan, stamp and updated pass. Do not guarantee lock-screen notification or delivery timing.
2. **Google next.** Before implementation verify current Wallet access and issuer requirements for customers in Türkiye using official sources. Only add a working Save to Google Wallet action after issuer configuration, signed save flow, updates and real-device verification. If unavailable, keep a valid mobile web card; do not fake installation buttons. Use screenshots as design inspiration for native passes, not a promise that provider-controlled layouts can match exactly.
3. **Later, separate scope:** marketing reminders and opt-in, NFC, subscriptions, advanced customization. Don't block the first build on these. Before commercial launch, have the owner verify the actual privacy/retention, KVKK, consent and provider requirements. Never assume compliance or make marketing sends during development.

## 7. Delivery milestones and acceptance

| Milestone | Exit check |
| --- | --- |
| 0. Inventory and baseline | Confirm repository, branch, package manager and nonproduction Supabase target; map every screenshot and asset; run baseline and note pre-existing failures. Start implementation in the same session. Work locally if external access is pending. |
| 1. UI, identity and workspace | Both auth screens and all eight dashboard references implemented; validated signup/sign-in, verification, one-time workspace setup, and tenant isolation. Real rows drive screens; synthetic seeds exercise empty/populated states. |
| 2. QR, card and loyalty | Join QR and personal QR differ; name-only join works; staff-only camera flow, cooldown/override/undo/redeem are tested, including concurrency, replay, wrong-tenant and signed-out cases. Verify with two devices if available and report if not. |
| 3. Apple and Google | Real-device verification per provider when access exists. Clearly label what's blocked, untested or deferred. |
| 4. Pilot and deploy preparation | README with setup commands, migration/rollback notes, anonymized demo seed and two-phone checklist; compare all screenshots at desktop/mobile; production build and tests pass. Request permission before remote production modifications or deployment. |

Minimum automated coverage: verified new user → setup exactly once; returning account → correct shop; incorrect password or unverified email → no access; two-tenant RLS; duplicate submit; name-only join; personalized QR without self-stamping; stamp progression and 5/5 cap; cooldown boundaries; override; undo/expiry; redeem twice; and day grouping at time-zone midnight. Add Playwright or equivalent end-to-end coverage for critical paths. Report which commands actually ran, test results, final screenshots, remaining blockers and a practical test checklist.
