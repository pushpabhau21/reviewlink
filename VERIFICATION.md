# ReviewLink — verification handoff

Verified in the workspace on **2026-12-01**. Deployment target: **Netlify with PostgreSQL**.

## Final results

| Check | Result |
| --- | --- |
| Initial PostgreSQL migration | **PASS** — committed migration applied; no pending migrations |
| `npm run db:seed`, run twice | **PASS** — one owner, two demo businesses, no duplicate seed records |
| `npm run typecheck` | **PASS** — zero TypeScript errors |
| `npm run lint` | **PASS** — zero errors and zero warnings |
| `npm run build` | **PASS** — Prisma generate + migrate deploy + optimized Next.js build |
| `npm audit` | **PASS** — zero reported dependency vulnerabilities at verification time |
| `npm run test:e2e` | **PASS** — all six end-to-end journeys, final run **1.1 minutes** |
| Owner-browser JavaScript / console errors | **PASS** — none across the final complete browser journeys |
| Public / mobile screenshot console checks | **PASS** — none on the verified screens |
| Independent local production-runtime smoke | **PASS** — production cookies, headers, redirects, QR images, and ZIP verified |

Versions verified include **Node 22.23.1, Next.js 15.5.29, Prisma 6.19.3, and PostgreSQL 15.20**. The committed lockfile contains the complete dependency versions.

## Six automated browser journeys

### 1. Owner sign-in, business creation, and sharing

- Logged in using the actual owner email and password from the private local environment.
- Verified show/hide password, the httpOnly cookie, SameSite=Lax, and a seven-day expiry.
- Created a business through the form using **only a Google Place ID** for the Google destination, **`@willowcoffee`** for Instagram, and an **India +91 number**.
- Verified the exact Google review URL, normalized Instagram URL, and WhatsApp number.
- Uploaded a logo and checked the stored, resized/compressed image is at most 60 KB.
- Checked the live preview responds to the active/paused switch.
- Verified the actual **“Your business is live”** screen remains on the creation route and includes **Share & NFC**.
- Checked public / QR / NFC clipboard variants, the default and edited WhatsApp share URLs, and Web Share API / copy fallback behavior.
- Decoded downloaded **1024×1024** and **512×512** PNGs and checked SVG responses.

### 2. Public page, analytics, and editing safeguards

- Opened every public anchor in a new tab and checked its exact destination, `target`, and `rel`.
- Verified three server-side views attributed to **QR, NFC, and other links**.
- Verified Google, Instagram, and WhatsApp clicks in the database and their displayed dashboard counts.
- Exercised both beacon tracking and the keepalive fetch fallback.
- Deliberately blocked analytics and confirmed it still did not block navigation.
- Verified Instagram / WhatsApp can each be omitted independently.
- Verified inactive businesses have no social buttons, unknown slugs return a branded **404**, duplicate slugs return **409**, and reserved slugs are rejected.
- Verified existing slugs are locked and require the explicit printed-QR / NFC warning confirmation.

### 3. Dynamic card codes and downloads

- Generated **three cards through the UI**, checked uniqueness and the unambiguous seven-character alphabet.
- Assigned a card using the searchable dropdown; followed `/q/<code>` to the expected business with `src=qr`.
- Reassigned the same code to the other demo business and confirmed the new destination took effect immediately.
- Verified **302**, never 301, and **`Cache-Control: no-store`**.
- Checked `src=nfc`, custom URL precedence, inline label editing, deactivation, and unassigned states.
- Verified a one-field patch does not clear unrelated card fields.
- Downloaded the actual ZIP through its UI button, opened it, and **decoded the generated card PNGs** to the expected tracked card URLs.
- Verified individual PNG / SVG downloads, per-card scan counts, and business-detail card assignment links.

### 4. Responsive design, contrast, and progressive enhancement

- Captured and inspected **360px, 390px, and 1280px** public screenshots in **both light and dark themes**.
- Also checked public horizontal overflow at **320px**.
- Verified all public buttons remain at least **64px high**.
- Sampled rendered text/background contrast across the public header, all button titles/subtitles, and footer: every checked region meets **4.5:1** or better.
- Verified reduced motion disables ambient animation.
- Verified public anchors are visible and have the correct destinations with **JavaScript disabled**.
- Captured mobile and desktop editor, Share & NFC, dashboard, and cards screens, and the mobile preview toggle.
- Verified no horizontal overflow or unexpected console / JavaScript errors on these screens.

The sampled contrast checks are practical regression checks, not a claim of an independent accessibility certification. Full-page documentation captures temporarily hide the fixed mobile navigation and place the sticky form action bar in normal flow so they do not cover content in a stitched screenshot. Viewport captures retain the real layout.

### 5. Authentication and input protections

- Verified guest access to every tested admin API / QR / ZIP route is rejected.
- Verified cross-origin owner mutations are rejected.
- Verified non-HTTPS destinations, non-Instagram profile hosts, invalid event types, and out-of-range card quantities are rejected.
- Verified unknown event slugs are ignored.
- Verified five failed login attempts are followed by a **429** with a retry interval.
- Changed the password through Settings, verified an older session was invalidated, logged out, and logged in with the new password.
- Restored the original owner password after testing.
- Checked robots exclusions and security headers.

### 6. Confirmed deletion behavior

- Confirmed card deletion can be cancelled, then completed.
- Confirmed the business deletion dialog explains that statistics are deleted.
- Verified business statistics cascade-delete and attached dynamic cards become unassigned.
- Test-created businesses and cards were removed without deleting the two seeded demos or the final preview cards.

## Independent production-mode checks

A separate **local `next start` production server** was started for verification and then stopped. The working development preview remains running.

Verified:

- Session cookie: **httpOnly + Secure + SameSite=Lax + Max-Age=604800**.
- Production framing protection: **X-Frame-Options: SAMEORIGIN**.
- Content-type protection: **X-Content-Type-Options: nosniff**.
- Live 302 / no-store card redirects, immediate reassignment, NFC source preservation, inactive and setup-pending pages.
- A 1024px business QR and all three preview-card PNGs inside the ZIP decode to the exact expected URLs.
- Guest admin API access is rejected.

## Preview data left ready to use

Two clearly labelled demo businesses remain:

- **Sunday Coffee** — `/r/demo-sunday-coffee`
- **The Bloom Studio** — `/r/demo-bloom-studio`

Three dynamic demonstration cards were created and exercised during production-mode verification:

| Label | Code | Final assignment |
| --- | --- | --- |
| Demo card 1 | `p968bzk` | Sunday Coffee, active |
| Demo card 2 | `keqxw86` | The Bloom Studio, active |
| Demo card 3 | `dgwjdf6` | Unassigned, active |

These local preview cards are intentionally not part of the seed script. A fresh deployment seeds only the owner and two demo businesses, as requested. The public / editor verification screenshots use a disposable **Willow Coffee** test fixture; that business is removed after the tests. Displayed statistics come from actual verification visits, not invented sample numbers.

## Fixes made during verification

- Corrected a qrcode renderer rounding case that produced a **1023px** image for a requested **1024px** download. The PNG pipeline now guarantees exact dimensions and was decoded again successfully.
- Increased WhatsApp subtitle contrast and added a subtle theme-appropriate footer backplate for legible text over gradients.
- Removed the decorative artwork's rectangular backdrop and improved mobile hero spacing / summary-card layout.
- Made dialog accessibility IDs unique and made paused-state previews match the public behavior.
- Fixed screenshot automation to preserve input carets, avoiding a Playwright DOM mutation racing React hydration. The final owner-console check covers all six journeys and passes.
- A concurrent build/browser run triggered Next.js development-mode memory self-restart in the sandbox. The final browser run was executed **separately** and passed. Run build and browser verification sequentially on memory-constrained machines.

## Not performed / deployment prerequisites

- **No live Netlify deployment was published.** Netlify configuration, PostgreSQL schema/native binary targets, migration workflow, and deployment documentation are supplied.
- A real Neon / Supabase production pool and custom domain have **not** been provisioned or tested. Set the six Netlify variables listed in the README and use a Prisma-compatible pooled connection mode.
- Physical NFC hardware was not available. URL/byte-capacity guidance, scan redirects, sources, and reassignment were tested in the browser; test your actual tag and phone before printing a batch.
- External destinations were intercepted during browser tests. No Google review was submitted, Instagram account followed, or WhatsApp message sent.
- The demo destinations are placeholders. Replace them with real business links before sharing with customers.
- In-memory throttling is per warm serverless instance, not a globally shared rate limiter. Very large all-card ZIP exports are subject to your Netlify function limits.

See **README.md** for setup/deployment and **FILES.md** for the complete source and screenshot inventory. No secrets or production credentials are included in the source archive.
