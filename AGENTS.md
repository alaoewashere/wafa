# Wafa (وفا): repository instructions for Codex

## Read before editing

1. Inspect this checkout, its existing instructions, `git status`, package manifest, lockfile, routes, tests, and any existing Supabase migrations. Preserve unrelated and uncommitted work. Do not create a second app or database if an existing one is the right target.
2. Read the updated `PLAN.md` in full. Find and open the supplied screenshots in `how the wafa dashboard should be/` and assets in `wafa brand/`, including files with spaces or `(1)` in their names. These may sit beside the checkout in the workspace rather than in Git. Read the actual images, not the Finder screenshots or filenames alone.
3. The newest screenshots govern appearance; the approved cat assets govern branding; this `PLAN.md` governs behavior and acceptance. Older files may describe the retired stamp-ring logo, colors, a separate signup flow, or unsafe demo behavior. Do not use those instructions. If an existing `AGENTS.md` has repository-specific rules, reconcile them rather than silently discarding them.
4. Confirm which existing GitHub repository, branch, and Supabase environment are in scope. Start from the current stack: Next.js App Router, strict TypeScript, Tailwind, shadcn/ui primitives styled to match Wafa, Supabase Auth/Postgres, and Vercel readiness. Use existing equivalents when already integrated; no gratuitous replatforming.
5. Keep real authentication, tenant scoping, authorization and mutations on the server/database. Never treat the prototype's browser storage, typed email, or a QR token as proof of identity. No browser service-role credentials, raw secrets, certificates or passwords in Git, prompts, logs, screenshots, or client bundles.

## How to work

- After the audit, implement immediately. Work in the milestone order in `PLAN.md`; missing Wallet credentials or hosting access do not block the local core. If the local reference folders are inaccessible, say exactly which are missing rather than declaring visual parity.
- Work locally or on an explicitly approved development branch. Never reset a remote database, apply migrations to production, push to a protected/default branch, change sharing, or deploy unless authorized. Leave migrations in version control and document how to run them. Do not ask for privileged credentials in chat.
- Every tenant has its own members, branches, customers, stamps, rewards, reports, device sessions and join links inside the same deployment. Protect with RLS, least-privilege grants and server authorization. Test against at least two demo tenants.
- Critical path: sign in or verify email → first workspace setup → dashboard → join QR → customer card → authenticated phone-camera stamping → cooldown / undo / redemption. No fake controls or sample numbers in live screens. Use synthetic fixtures for tests only.
- Match the referenced screenshots in Arabic RTL at desktop size and adapt cleanly to phone widths. Keep the approved assets and layout, verify with fresh screenshots, and implement loading, empty, error, and confirmation states without changing the visual language.
- Before declaring a milestone complete, run the actual project scripts for typecheck, tests and production build, plus the relevant integration/visual checks. Report the commands, what passed, what could not be verified, and how to continue. Never claim a Wallet pass or production rollout works until verified.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
