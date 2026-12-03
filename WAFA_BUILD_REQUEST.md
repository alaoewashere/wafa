Build Wafa (وفا), my multi-tenant barbershop loyalty app, in the repository I provide. Recreate the approved Wafa design as closely as possible. Do not invent a new visual direction or give me only a plan.

Read `AGENTS.md` and then `PLAN.md` in full. Open and inspect every actual image in `how the wafa dashboard should be/` and the source assets in `wafa brand/`. Find these folders in the project workspace even if the Finder filenames include spaces or “(1)”. The newest screenshots and black-cat assets override old mockups, colors and logos. Match all eight dashboard screens plus the centered sign-in and first-time setup screens. Use the real Wafa SVGs and WebP, not placeholders. When comparing, render pages at desktop and phone sizes and correct visible differences.

GitHub repository: [https://github.com/alaoewashere/wafa.git](https://github.com/alaoewashere/wafa.git)  
Supabase development project: [https://kccvhdgmvvtkkflffjje.supabase.co](https://kccvhdgmvvtkkflffjje.supabase.co) , sb_publishable_R8MAgNuzjMNxA-WulwRV1w_gGBj2Kpt

Audit the existing repo and Supabase setup first; do not overwrite existing work, create a replacement project, reset a remote database, or deploy to production. Keep the existing stack where it fits: Next.js App Router/TypeScript, Tailwind/shadcn, Supabase Auth/Postgres, Vercel-ready. Use validated server-backed auth and tenant isolation, not the prototype's browser-only logic. If a connector, credential, or screenshot is missing, name it and keep building what can be done locally.

The required onboarding is one email/password entry screen with no “جديد على وفا؟ أنشئ حساب محل” line. First-time users verify their email, then see, in order: English shop name, Arabic shop name, branch name, IANA time zone, Create workspace. Returning authorized users go directly to their workspace. Each shop has its own dashboard, customers, branch, reports, and join QR.

After the initial audit, start implementation immediately and continue through the milestones in `PLAN.md` as far as the available access allows. Prioritize the complete web workflow: dashboard → shop join QR → customer card → signed-in barber scans the personal QR with the normal phone camera and stamps from the result screen. Keep the five-stamp reward, 48-hour default cooldown, override, undo, redemption and audit behavior in the plan. Apple Wallet comes first; Google Wallet follows when issuer access is verified. Missing Wallet credentials must not block the web version.

Run the checks, compare screenshots, and report files changed, exact commands/results, remaining blockers, and how I can test with two phones. Don't claim anything is done that hasn't been verified.
