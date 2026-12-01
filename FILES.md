# ReviewLink — file inventory

Every application, configuration, migration, asset, test, documentation, and screenshot file in the handoff is listed below. Paths are relative to the project root.

`reviewlink-source.zip` is the complete portable source handoff. It excludes private environment values, dependencies, build caches, and generated test reports. The workspace's `.env` is **not** in that archive.

## Root configuration and documentation

- `.env.example` — environment template with no real secrets.
- `.gitignore` — excludes private environment values and generated artifacts.
- `README.md` — five-step local setup, environment table, Netlify/PostgreSQL deployment, domain and NFC notes.
- `VERIFICATION.md` — recorded build, browser, production-runtime, and visual verification results.
- `FILES.md` — this inventory.
- `compose.yaml` — optional loopback-only local PostgreSQL Docker service.
- `eslint.config.mjs` — Next.js / TypeScript lint configuration, zero-warning policy.
- `netlify.toml` — Netlify build, Node version, and Next.js runtime plugin.
- `next-env.d.ts` — Next.js-generated TypeScript declarations.
- `next.config.ts` — Next.js configuration, security headers, development preview origins, separate build directories.
- `package.json` — runtime dependencies, tooling, and requested scripts.
- `package-lock.json` — reproducible dependency versions.
- `playwright.config.ts` — browser-test configuration.
- `postcss.config.mjs` — Tailwind/PostCSS configuration.
- `prisma.config.ts` — Prisma migration and seed configuration.
- `tailwind.config.ts` — colors, typography, shadows, and Tailwind scan paths.
- `tsconfig.json` — strict TypeScript configuration.

## PostgreSQL schema, migration, and seed

- `prisma/schema.prisma`
- `prisma/seed.ts`
- `prisma/migrations/migration_lock.toml`
- `prisma/migrations/20261201042613_init/migration.sql`

## Application shell and public routes

- `src/app/layout.tsx`
- `src/app/page.tsx`
- `src/app/globals.css`
- `src/app/icon.svg`
- `src/app/not-found.tsx`
- `src/app/error.tsx`
- `src/app/robots.ts`
- `src/app/r/[slug]/page.tsx`
- `src/app/q/[code]/route.ts`
- `src/middleware.ts`

## Owner pages

- `src/app/admin/login/page.tsx`
- `src/app/admin/(workspace)/layout.tsx`
- `src/app/admin/(workspace)/loading.tsx`
- `src/app/admin/(workspace)/page.tsx`
- `src/app/admin/(workspace)/businesses/new/page.tsx`
- `src/app/admin/(workspace)/businesses/[id]/page.tsx`
- `src/app/admin/(workspace)/cards/page.tsx`
- `src/app/admin/(workspace)/settings/page.tsx`

## API routes

- `src/app/api/auth/login/route.ts`
- `src/app/api/auth/logout/route.ts`
- `src/app/api/admin/password/route.ts`
- `src/app/api/admin/businesses/route.ts`
- `src/app/api/admin/businesses/[id]/route.ts`
- `src/app/api/admin/slugs/route.ts`
- `src/app/api/admin/qr/[kind]/[id]/route.ts`
- `src/app/api/admin/cards/route.ts`
- `src/app/api/admin/cards/[id]/route.ts`
- `src/app/api/admin/cards/qr.zip/route.ts`
- `src/app/api/events/route.ts`
- `src/app/api/logo/[slug]/route.ts`

## Components

- `src/components/admin-shell.tsx`
- `src/components/brand.tsx`
- `src/components/business-form.tsx`
- `src/components/business-list.tsx`
- `src/components/business-stats.tsx`
- `src/components/cards-manager.tsx`
- `src/components/delete-business.tsx`
- `src/components/login-form.tsx`
- `src/components/password-form.tsx`
- `src/components/public-experience.tsx`
- `src/components/public-status.tsx`
- `src/components/share-panel.tsx`
- `src/components/social-icons.tsx`
- `src/components/ui.tsx`

## Shared and server libraries

- `src/lib/api.ts`
- `src/lib/auth.ts`
- `src/lib/card-status.ts`
- `src/lib/client-api.ts`
- `src/lib/db.ts`
- `src/lib/logo.ts`
- `src/lib/origin.ts`
- `src/lib/qr.ts`
- `src/lib/rate-limit.ts`
- `src/lib/session.ts`
- `src/lib/types.ts`
- `src/lib/utils.ts`
- `src/lib/validation.ts`

## Visual assets

- `public/images/sunday-logo.png` — demo coffee logo.
- `public/images/bloom-logo.png` — demo studio logo.
- `public/images/connect-card-cutout.webp` — transparent, optimized illustration used in the interface.
- `public/images/connect-card.png` — original decorative illustration source.
- `public/images/connect-card.webp` — optimized illustration source before backdrop removal.

The illustration's embossed pattern is decorative, not a functional QR code. Functional QR codes are generated through the authenticated routes.

## Automated tests

- `tests/reviewlink.spec.ts` — six complete owner/customer journeys, including QR decoding, screenshots, rendered text-contrast checks, source tracking, authorization, password rotation, and deletion.

## Screenshots — 21 files

### Public page, required sizes and themes

- `screenshots/public-light-360.png`
- `screenshots/public-light-390.png`
- `screenshots/public-light-1280.png`
- `screenshots/public-dark-360.png`
- `screenshots/public-dark-390.png`
- `screenshots/public-dark-1280.png`
- `screenshots/demo-public-390.png` — the actual seeded Sunday Coffee preview.

### Business editor and sharing

- `screenshots/add-business-desktop.png`
- `screenshots/add-business-desktop-top.png`
- `screenshots/add-business-mobile.png`
- `screenshots/live-preview-mobile.png`
- `screenshots/business-live.png`
- `screenshots/share-nfc-desktop.png`
- `screenshots/share-nfc-mobile.png`

### Workspace and login

- `screenshots/dashboard-desktop.png`
- `screenshots/dashboard-mobile.png`
- `screenshots/dashboard-mobile-top.png`
- `screenshots/cards-desktop.png`
- `screenshots/cards-mobile.png`
- `screenshots/login-desktop.png`
- `screenshots/login-mobile.png`

## Downloadable handoff

- `reviewlink-source.zip` — source, configuration, migrations, assets, tests, docs, and screenshots. Does not include itself inside the archive.

## Private/local and generated files

The following were also created locally, but are **not portable source deliverables** and are excluded from the archive:

- `.env` — generated private local database credentials, owner credentials, and session secret. Not committed or published.
- `tsconfig.tsbuildinfo` — generated TypeScript incremental cache.
- `.next/` — generated optimized production build and native runtime traces.
- `.next-dev/` — generated development compilation/cache.
- `node_modules/` — npm-installed dependencies and generated Prisma Client/native engines.
- `playwright-report/` — generated HTML test report.
- `test-results/` — generated Playwright run state and, for failed runs, traces/screenshots. Excluded because traces can contain private session or form data.

System-installed PostgreSQL/browser binaries and PostgreSQL's local database files are environment infrastructure, not application files. Production uses the external PostgreSQL database configured through `DATABASE_URL`; no local database volume is shipped or required on Netlify.
