# ReviewLink

**A little link. A better connection.**

A single-owner app for local businesses. Put one public link on a QR code or NFC card and give customers three straightforward ways to connect: **Google reviews, Instagram, and WhatsApp**. The mobile-first customer page has frosted glass, soft gradients, CSS-only 3D depth, and accessible motion. There is no review-writing feature, star-rating form, AI, billing, coupons, language switcher, or multi-user system.

**Deployment target: Netlify + pooled PostgreSQL.** This project does not use SQLite, a production local disk, or a file-storage service.

## What's included

- Owner login, seven-day signed sessions, logout, and password changes.
- Businesses dashboard, search, live/paused controls, and quick sharing actions.
- Business editor with client-side logo optimization and an immediate phone preview.
- A success screen with a complete **Share & NFC** panel after creation.
- Authenticated high-resolution PNG / SVG QR downloads with error correction **H**.
- QR / NFC / other-link analytics, with no IP addresses, user agents, or personal data in events.
- Dynamic **Card codes**: print `/q/<code>` once, then reassign the destination whenever you want.
- Batch card generation (1–200), inline editing, searchable business assignment, custom HTTPS overrides, scan counts, and ZIP downloads.
- Two clearly labelled demo businesses with placeholder destinations. Replace their links before using them with real customers.

## Stack

Next.js 15 App Router · React 19 · TypeScript · Tailwind CSS · Framer Motion · Lucide · Prisma 6 · PostgreSQL · Zod · bcryptjs · jose · qrcode · Sharp (exact-size server-side QR rendering) · JSZip (admin downloads only).

Fonts are bundled locally. There are no external font requests, public-page charting packages, or 3D libraries. The public page's initial JavaScript is approximately 136 KB in the verified build, including the shared Next.js / React runtime.

## Local setup — five steps

Use Node.js **22+**, npm, and a disposable development PostgreSQL database.

### 1. Install

```bash
npm install
```

`postinstall` generates Prisma Client. The checked-in lockfile pins tested package versions. Use `npm ci` for reproducible installations.

### 2. Copy and configure the environment

```bash
cp .env.example .env
openssl rand -hex 32
```

Put the random output into `SESSION_SECRET`. Set a valid `ADMIN_EMAIL` and a unique `ADMIN_PASSWORD` of at least 12 characters (at most 72 UTF-8 bytes). Never commit `.env` or place secrets in a `NEXT_PUBLIC_*` variable.

For a hosted development database, set `DATABASE_URL` to a **pooled** PostgreSQL URL from Neon or Supabase. Keep development and production databases separate.

Alternatively, use the included **local PostgreSQL Docker** setup:

1. Choose a local database password and put it in both `POSTGRES_PASSWORD` and the password segment of `DATABASE_URL` in `.env`.
2. Run:

```bash
docker compose up -d
```

The local URL is `postgresql://reviewlink:<URL_ENCODED_PASSWORD>@localhost:5432/reviewlink?schema=public`. The Docker database listens on loopback only. The Docker volume is for local development, not Netlify production.

### 3. Migrate

```bash
npx prisma migrate deploy
```

This applies the committed initial migration. For future schema changes, use `npm run db:migrate -- --name <change-name>` against a development database and commit the resulting migration. `migrate dev` may require a separate shadow database or database-creation permission; it is not the production deployment command.

### 4. Seed

```bash
npm run db:seed
```

This creates the single owner and two demo businesses. It is safe to run twice: an existing owner's password and existing demo edits are **not overwritten**. A different `ADMIN_EMAIL` is rejected if an owner already exists. Change the password in Settings, not by rerunning the seed.

### 5. Run

```bash
npm run dev
```

Open `http://localhost:3000/admin` and sign in using the email and password you set. Customer demos:

- `http://localhost:3000/r/demo-sunday-coffee`
- `http://localhost:3000/r/demo-bloom-studio`

The root `/` sends owners to `/admin`, which requires login. The development server binds to `0.0.0.0` so a sandbox preview or another device on your trusted local network can access it. Use your actual origin when testing NFC from a phone; `localhost` on a phone is the phone, not your computer.

## Environment variables

| Variable | Required? | Purpose |
| --- | --- | --- |
| `DATABASE_URL` | **Yes** | **Pooled PostgreSQL connection string** for the app and migration command. Use the pooled Neon hostname or a compatible Supabase pooler. Use TLS as required by the provider. A direct local Docker PostgreSQL URL is fine for development. |
| `SESSION_SECRET` | **Yes** | Cryptographically random signing / in-memory rate-limit hashing secret, **32+ characters**. Changing it signs out existing sessions. |
| `ADMIN_EMAIL` | **For seed** | Email for the one owner. Used by `npm run db:seed`, not as an authentication bypass. Set it in Netlify and in the local shell used for the production seed. |
| `ADMIN_PASSWORD` | **For seed** | Initial owner password, **12+ characters and at most 72 UTF-8 bytes**. Hashed with bcrypt cost 12. Never embedded in client code. |
| `BASE_URL` | Strongly recommended in production | Public origin, e.g. `https://reviews.example.com`, without a path. All shared QR / NFC URLs use this origin. When empty, the trusted request origin is used. Use HTTPS in production. |
| `SITE_NAME` | No | Display name, default **ReviewLink**. Also used in the customer page's “Powered by” footer. |
| `POSTGRES_PASSWORD` | Local Docker only | Database password consumed by `compose.yaml`; match the encoded password in the local `DATABASE_URL`. **Not needed on Netlify.** |
| `TEST_BASE_URL` | Tests only | Optional local running app origin, default `http://localhost:3000`. Browser tests refuse non-local hosts and temporarily rotate the owner password. **Not needed on Netlify.** |

Do not expose any of these secrets through `NEXT_PUBLIC_*`. Netlify must make `DATABASE_URL` and `SESSION_SECRET` available to the deployed server runtime, not just the build. `BASE_URL` and `SITE_NAME` also need runtime availability.

## Deploy to Netlify

Deployment is prepared but has not been published to a Netlify account. The repository is configured for Netlify's Next.js runtime.

### 1. Create your PostgreSQL database

Create a Neon or Supabase production database and obtain a **pooled PostgreSQL connection string**. Neon normally uses a `-pooler` hostname. With Supabase, choose a pooler mode compatible with Prisma and migration commands; session pooling is often the simplest choice. A low connection limit is appropriate for serverless instances.

Keep the database near your Netlify function region. Make sure its access controls permit Netlify builds and runtime functions and your machine for the one-time seed. Do not turn TLS off to bypass certificate errors.

Some transaction poolers do not support migration advisory locks or prepared statements in the same way as a normal connection. Use a provider-supported Prisma-compatible pool / session mode. Verify `prisma migrate deploy` with your selected pooled URL before your first deployment. Do not run `migrate dev` in production.

The schema is already PostgreSQL; **do not switch providers**:

```prisma
generator client {
  provider      = "prisma-client-js"
  binaryTargets = ["native", "rhel-openssl-3.0.x"]
}

datasource db {
  provider = "postgresql"
  url      = env("DATABASE_URL")
}
```

### 2. Configure the Netlify site

Connect your repository to a new Netlify site. The included `netlify.toml` uses:

```toml
[build]
  command = "npm run build"
  publish = ".next"

[build.environment]
  NODE_VERSION = "22"
  NEXT_TELEMETRY_DISABLED = "1"

[[plugins]]
  package = "@netlify/plugin-nextjs"
```

The Next.js plugin is included as a dev dependency. Use the Next.js runtime, **not** `next export`, a static-only adapter, or a catch-all SPA rewrite. Do not add a `/* -> /index.html` rewrite: it would break server routes.

### 3. Set environment variables

In Netlify's environment settings, set:

```text
DATABASE_URL
SESSION_SECRET
ADMIN_EMAIL
ADMIN_PASSWORD
BASE_URL
SITE_NAME
```

Set build and function/runtime scopes appropriately. Initially, `BASE_URL` can be your production `https://<site>.netlify.app` origin. Do not print or distribute final QR / NFC links until your permanent domain is configured.

### 4. Deploy

The required package scripts are already in place:

```json
{
  "build": "prisma generate && prisma migrate deploy && next build",
  "postinstall": "prisma generate",
  "db:seed": "tsx prisma/seed.ts"
}
```

The build requires a reachable database. It applies committed migrations but **does not seed or reset your data**. Use a separate database for Deploy Previews and branch builds, or disable database-changing previews. Never point unrelated previews at your production database inadvertently. Do not enable a build mode that removes Prisma before the build command runs.

### 5. Seed production once from your machine

From a local checkout, supply the production `DATABASE_URL`, `ADMIN_EMAIL`, and `ADMIN_PASSWORD` in a private shell or temporary local environment file, then run:

```bash
npm run db:seed
```

Shell environment values take precedence over `.env`. Do not put real credentials in command examples, shell history, screenshots, or commits. Ensure your network can reach the production database. Open `/admin/login` and verify sign-in. The seed is idempotent, so an accidental rerun will not reset your password.

### 6. Connect your custom domain

In Netlify Domain management, add your permanent domain or subdomain. Follow the DNS records shown by Netlify, wait for DNS propagation, and enable / verify HTTPS. Set `BASE_URL` to the permanent HTTPS origin and redeploy so all future links use it. Keep the old origin redirecting to the new one if old cards have already been distributed.

### 7. Verify production behavior

- Sign in, create a business, and open its `/r/<slug>` page.
- Download a QR PNG, scan it with a phone, and verify the review / social destinations.
- Generate a card, assign it, and verify `/q/<code>` returns **302**, not 301, and `Cache-Control: no-store`.
- Reassign the card and tap / scan it again. The new destination must take effect immediately.
- Check the authenticated ZIP and SVG downloads and a password change.
- Do not add CDN rules that cache `/q/*`, `/api/*`, or `/admin/*`.

### Stable URLs are the product

**Keep the domain and business slug stable once QR codes or NFC cards have been printed or written.** The editor locks existing slugs behind a confirmation warning. Changing a direct `/r/<slug>` link breaks old printed business QR codes and NFC links. Updating its Google, Instagram, or WhatsApp destination does not.

For cards that may be reassigned, print or write the permanent `/q/<code>` URL. Reassigning its business or custom HTTPS destination does not change its code. Card codes themselves cannot be edited. Deleting a card permanently invalidates that physical card's link. Deleting a business sets its cards to **Unassigned**, while deleting that business's statistics.

## Routes

| Route | Behavior |
| --- | --- |
| `/admin/login` | Owner login with show/hide password and friendly throttled errors. |
| `/admin` | Businesses, search, totals, page views, quick actions. |
| `/admin/businesses/new` | Three-card editor, live preview, then a real success screen. |
| `/admin/businesses/[id]` | Share & NFC, 30-day stats, assigned cards, editor, deletion. |
| `/admin/cards` | Generate, assign, edit, deactivate, download, and delete card codes. |
| `/admin/settings` | Change password only. |
| `/r/[slug]` | Fresh server-rendered customer page. `?src=qr`, `?src=nfc`, or other/link. |
| `/q/[code]` | Dynamic card lookup and non-cacheable 302 redirect. Missing/invalid/inactive cards show a branded inactive page. Cards without an available destination show a setup-pending page. |
| `POST /api/events` | Validated, rate-limited, non-blocking public click analytics. |
| `/api/admin/*` | Session-protected, validated owner APIs. |
| `/api/admin/qr/[business\|card]/[id]` | Authenticated PNG/SVG QR; `format`, `size`, `download` query options. |
| `/api/admin/cards/qr.zip` | Authenticated ZIP, generated in memory, PNGs named by code. |
| `/api/logo/[slug]` | Public image response from the saved logo for Open Graph sharing. |

Card precedence: inactive → custom HTTPS override → active assigned business → setup pending. Card links default to `src=qr` unless `src=nfc` is given. A business page defaults other/unknown sources to `link`.

## Security, privacy, and deployment details

- Passwords are hashed with bcryptjs (cost 12); no plaintext password is stored in the database.
- JWT sessions use `jose`, HS256, issuer/audience validation, a seven-day expiry, and a `httpOnly`, `sameSite=lax` cookie, secure in production.
- Password versioning invalidates old sessions on password changes. Middleware validates the signature; pages and **every admin API handler** also validate the live owner and password version against PostgreSQL.
- All state-changing owner requests, including login, require a matching Origin. Forwarded origins and IP headers must come from a trusted proxy; Netlify supplies these headers. Do not deploy behind a proxy that blindly preserves spoofed forwarding headers.
- Login is throttled to five attempts per ten minutes per keyed IP hash, with the bucket reset on successful authentication. Password changes have their own throttle. Public click events and card scans have separate limits.
- Rate limits are **in-memory, per warm instance**, not a globally coordinated service. Netlify cold starts / parallel instances do not share counters. This is the requested simple baseline; use platform-level rate limiting if you need global production enforcement.
- Only keyed hashes are held temporarily in the bounded in-memory limiter. Events store **no IP address, user agent, referrer, name, or other customer personal data**. Hosting providers may keep their own infrastructure/access logs; review those settings separately.
- The event `businessId` is nullable so an unassigned card or a custom-URL-only card can record a scan. Attached business events cascade on business deletion. Card deletion sets its event `cardId` to null; a business's historical scan count is not silently rewritten.
- Customer-page views and card scans use Next.js `after()` for non-blocking writes. Clicks use `sendBeacon`, with a keepalive fetch fallback. Navigation is always a plain anchor and never waits for analytics. Failed analytics writes are ignored.
- `BASE_URL` and redirect targets are checked for HTTP(S) protocols. Google, Instagram, and custom destination inputs require HTTPS; Instagram is normalized to a genuine Instagram profile hostname and handle. React escapes text, colors are validated hex values, and uploaded SVG is not accepted.
- Logo upload is client-only: PNG/JPG/WEBP, maximum 2 MB, center-cover crop to 256×256, compressed below 60 KB, and stored as a data URL in PostgreSQL. The server validates size and file signatures. No persistent runtime files are written.
- QR images, SVGs, and ZIPs are generated in memory. ZIP exports are intended for modest business batches; generate 1–200 cards per request. Very large inventories can exceed a serverless function's memory/time/response limits, so check your Netlify plan before doing unusually large all-card exports.
- Security headers include `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`, and production `X-Frame-Options: SAMEORIGIN`. The phone preview is an in-page component, not an external iframe. Development allows the Arena sandbox's embedded preview; production retains framing protection.
- `/r/[slug]` is `force-dynamic`; `/q/[code]` always uses `NextResponse.redirect(..., { status: 302 })` and `Cache-Control: no-store`. The public page records only a view for active businesses.
- Unknown business slugs use a branded 404. Inactive businesses display “We'll be back soon” and no social buttons. Missing optional channels hide only their button.
- The Google button's five stars are decorative, `aria-hidden`, and never collect or suggest a rating. Motion is disabled under `prefers-reduced-motion`; anchors remain visible and functional without JavaScript.

## NFC notes

Use NTAG213, NTAG215, or NTAG216 cards/stickers. Install a writer such as NFC Tools, choose **Write → Add a record → URL/URI**, paste the NFC link, and hold the card to the phone. Test with an NFC-capable phone. Optionally lock the card **after** testing; locking is permanent. A locked card is still dynamically reassignable through its `/q/<code>` destination.

The UI displays UTF-8 link byte length and a conservative **Fits NTAG213** badge at **137 bytes or less**. Actual NDEF overhead and writer behavior vary; test your physical tags before a large batch. If the link is longer, use a shorter domain/slug or a higher-capacity tag. The link points to ReviewLink rather than directly to Google so the owner can edit destinations without reprinting anything.

## Verification and screenshots

With the development server running and a seeded **disposable local database**:

```bash
npm run typecheck
npm run lint
npm run build
npx playwright install --with-deps chromium
npm run test:e2e
```

`npm run build` includes `prisma generate`, `prisma migrate deploy`, Next.js's type checks, and its production compilation. `npm run lint` permits **zero warnings**.

The Playwright suite exercises actual form entry, the Place ID path, normalized Instagram and WhatsApp links, sharing and clipboard behavior, QR PNG decoding, SVGs, ZIP contents, sources and statistics, missing/inactive states, duplicate slugs, card generation and reassignment, authorization, same-origin validation, throttling, password rotation, and deletion.

Tests intercept external destinations locally: they do **not** submit Google reviews, follow Instagram accounts, or send WhatsApp messages. They clean up their own businesses/cards and restore the owner's original password hash. Do not run them against a production database. Test-generated statistics from visiting the two seeded demo businesses may remain, so dashboard counts are actual visits, not fabricated sample metrics.

Screenshots are saved under `screenshots/`, including:

- Public page at **360px, 390px, and 1280px**, each in **light and dark** themes.
- Desktop and mobile business editors, plus the mobile preview toggle.
- Desktop and mobile **Share & NFC** panels.
- Owner dashboard, login, card manager, and creation-success screen.

See `VERIFICATION.md` for recorded results and `FILES.md` for the complete handoff file inventory. Generated dependencies, caches, test reports, and private `.env` contents are not source deliverables.

## Development notes

- Development artifacts use `.next-dev`; production uses `.next`. A production build can run without corrupting a running development preview.
- `SESSION_SECRET`, passwords, and database URLs are never hard-coded in source. `.env` is ignored by Git.
- The Prisma schema intentionally stays on Prisma 6's datasource convention to match the requested `env("DATABASE_URL")` and Netlify native binary targets.
- Compatible overrides keep Next.js 15's PostCSS and Prisma tooling dependencies on patched releases. Commit `package-lock.json` with `package.json` changes and rerun verification after upgrades.
- The dashboard illustration is decorative original artwork; its embossed pattern is not a downloadable/scannable QR. Only the QR previews and authenticated download endpoints contain functional QR codes.
