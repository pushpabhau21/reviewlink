import "dotenv/config";
import { test, expect, type BrowserContext, type Page } from "@playwright/test";
import { PrismaClient } from "@prisma/client";
import { readFile, mkdir } from "node:fs/promises";
import { randomBytes } from "node:crypto";
import JSZip from "jszip";
import { PNG } from "pngjs";
import jsQR from "jsqr";

const db = new PrismaClient();
const origin = process.env.TEST_BASE_URL || "http://localhost:3000";
const publicOrigin = process.env.BASE_URL || origin;
const fullCaptureStyle = 'nav[aria-label="Mobile navigation"] { visibility: hidden !important; } .form-layout form > .sticky { position: static !important; }';
const run = Date.now().toString(36);
const testAddress = `2001:db8::${randomBytes(2).toString("hex")}:${randomBytes(2).toString("hex")}`;
const slug = `test-willow-${run}`;
const placeId = "ChIJ_REVIEWLINK_E2E_DEMO";
const google = `https://search.google.com/local/writereview?placeid=${placeId}`;
const instagram = "https://www.instagram.com/willowcoffee/";
const message = "Hi! I just visited Willow Coffee & wanted to connect.";
const whatsapp = `https://wa.me/919876543210?text=${encodeURIComponent(message)}`;
const email = process.env.ADMIN_EMAIL!;
const password = process.env.ADMIN_PASSWORD!;
let owner: BrowserContext;
let page: Page;
let businessId = "";
let cardIds: string[] = [];
let codes: string[] = [];
let originalPasswordHash = "";
const ownerConsoleErrors: string[] = [];
let payload: Record<string, unknown>;

function decodePng(buffer: Buffer) {
  const png = PNG.sync.read(buffer);
  return { png, decoded: jsQR(new Uint8ClampedArray(png.data), png.width, png.height)?.data };
}
async function updateBusiness(changes: Record<string, unknown>) {
  payload = { ...payload, ...changes };
  const response = await owner.request.put(`/api/admin/businesses/${businessId}`, { data: payload, headers: { Origin: origin } });
  expect(response.status(), await response.text()).toBe(200);
}
async function assertNoOverflow(target: Page) {
  expect(await target.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `Horizontal overflow on ${target.url()}`).toBe(true);
}
async function assertPublicTextContrast(target: Page) {
  const image = PNG.sync.read(await target.screenshot({ animations: "disabled", caret: "initial" }));
  const items = await target.locator(".public-header h1,.public-header p,.social-title,.social-subtitle,.public-footer>span:last-child").evaluateAll((elements) => elements.map((element) => {
    const rect = element.getBoundingClientRect();
    return { text: element.textContent, color: getComputedStyle(element).color, x: rect.x, y: rect.y, width: rect.width };
  }));
  const luminance = (rgb: number[]) => rgb.map((value) => {
    const channel = value / 255;
    return channel <= .04045 ? channel / 12.92 : ((channel + .055) / 1.055) ** 2.4;
  }).reduce((total, value, index) => total + value * [.2126, .7152, .0722][index], 0);
  for (const item of items) {
    const foreground = luminance(item.color.match(/[\d.]+/g)!.slice(0, 3).map(Number));
    let minimum = 100;
    // Sample the gradient immediately above the line box, avoiding antialiased glyph pixels.
    for (let index = 0; index < 7; index++) {
      const x = Math.max(0, Math.min(image.width - 1, Math.floor(item.x + 2 + (item.width - 4) * index / 6)));
      const y = Math.max(0, Math.min(image.height - 1, Math.floor(item.y - 2)));
      const offset = (y * image.width + x) * 4;
      const background = luminance([image.data[offset], image.data[offset + 1], image.data[offset + 2]]);
      minimum = Math.min(minimum, (Math.max(foreground, background) + .05) / (Math.min(foreground, background) + .05));
    }
    expect(minimum, `Text contrast for “${item.text}”`).toBeGreaterThanOrEqual(4.5);
  }
}
async function waitForQr(target: Page) {
  await expect.poll(() => target.locator('img[alt^="QR code for"]').evaluate((image) => (image as HTMLImageElement).complete && (image as HTMLImageElement).naturalWidth > 0)).toBe(true);
}

test.describe.serial("ReviewLink — complete owner and customer journeys", () => {
  test.beforeAll(async ({ browser }) => {
    if (!email || !password) throw new Error("Set ADMIN_EMAIL and ADMIN_PASSWORD and seed a disposable development database before running tests.");
    if (!["localhost", "127.0.0.1"].includes(new URL(origin).hostname)) throw new Error("These tests change the owner's password temporarily. Run them against a local, disposable development instance only.");
    const account = await db.adminUser.findUniqueOrThrow({ where: { email } });
    originalPasswordHash = account.passwordHash;
    await mkdir("screenshots", { recursive: true });
    owner = await browser.newContext({ baseURL: origin, viewport: { width: 1440, height: 1000 }, extraHTTPHeaders: { "x-forwarded-for": testAddress }, permissions: ["clipboard-read", "clipboard-write"] });
    // External destinations are intercepted. Tests never send reviews, follows, or WhatsApp messages.
    await owner.route(/https:\/\/(search\.google\.com|www\.instagram\.com|wa\.me|example\.com)\//, (route) => route.fulfill({ status: 200, contentType: "text/html", body: "<!doctype html><title>Test destination</title><p>Outbound destination verified locally.</p>" }));
    page = await owner.newPage();
    page.on("console", (entry) => { if (entry.type() === "error") ownerConsoleErrors.push(entry.text()); });
    page.on("pageerror", (error) => ownerConsoleErrors.push(error.message));
  });

  test.afterAll(async () => {
    if (originalPasswordHash) await db.adminUser.update({ where: { email }, data: { passwordHash: originalPasswordHash } });
    if (cardIds.length) await db.card.deleteMany({ where: { id: { in: cardIds } } });
    if (businessId) await db.business.deleteMany({ where: { id: businessId } });
    await owner?.close();
    await db.$disconnect();
  });

  test("sign in, create with Place ID + @handle + India number, and share", async () => {
    await page.goto("/admin/login");
    await page.getByLabel("Email address").fill(email);
    await page.getByLabel("Password", { exact: true }).fill(password);
    await page.getByRole("button", { name: "Show password" }).click();
    await expect(page.getByLabel("Password", { exact: true })).toHaveAttribute("type", "text");
    await page.getByRole("button", { name: "Hide password" }).click();
    await page.getByRole("button", { name: "Sign in to your workspace" }).click();
    await expect(page).toHaveURL(`${origin}/admin`);
    const cookie = (await owner.cookies()).find((item) => item.name === "reviewlink_session")!;
    expect(cookie.httpOnly).toBe(true);
    expect(cookie.sameSite).toBe("Lax");
    expect(cookie.expires - Date.now() / 1000).toBeGreaterThan(6.9 * 24 * 60 * 60);
    await expect(page.getByRole("heading", { name: "Your workspace, connected." })).toBeVisible();
    await page.screenshot({ caret: "initial", path: "screenshots/dashboard-desktop.png", fullPage: true, style: fullCaptureStyle });
    await page.getByRole("link", { name: "Add business", exact: true }).click();
    await page.getByLabel("Business name", { exact: true }).fill("Willow Coffee");
    await expect(page.getByLabel("Your page link")).toHaveValue("willow-coffee");
    await page.getByLabel("Your page link").fill(slug);
    await page.getByLabel("Tagline", { exact: false }).fill("Coffee, community & a little everyday joy.");
    await page.getByRole("button", { name: "Or paste your Google Place ID" }).click();
    await page.getByLabel("Google Place ID", { exact: true }).fill(placeId);
    await page.getByLabel("Instagram", { exact: false }).fill("@willowcoffee");
    await page.getByLabel("Country code", { exact: true }).selectOption("91");
    await page.getByLabel("WhatsApp number", { exact: false }).fill("9876543210");
    await page.getByLabel("Pre-filled message", { exact: false }).fill(message);
    await page.getByLabel("Upload business logo").setInputFiles("public/images/sunday-logo.png");
    await expect(page.getByAltText("Logo preview")).toBeVisible();
    await page.getByRole("switch", { name: "Business is active" }).click();
    await expect(page.locator(".phone-frame").getByRole("heading", { name: "We'll be back soon" })).toBeVisible();
    await page.getByRole("switch", { name: "Business is active" }).click();
    await expect(page.locator(".phone-frame .social-link")).toHaveCount(3);
    await expect(page.getByText("This link is yours to use.")).toBeVisible();
    if (await page.getByRole("button", { name: "Dismiss notification" }).isVisible()) await page.getByRole("button", { name: "Dismiss notification" }).click();
    await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
    await page.screenshot({ caret: "initial", path: "screenshots/add-business-desktop.png", fullPage: true, style: fullCaptureStyle });
    await page.screenshot({ caret: "initial", path: "screenshots/add-business-desktop-top.png" });
    const createResponse = page.waitForResponse((response) => response.url().endsWith("/api/admin/businesses") && response.request().method() === "POST");
    await page.getByRole("button", { name: "Create business", exact: true }).click();
    const response = await createResponse;
    expect(response.status()).toBe(201);
    const { business } = await response.json();
    businessId = business.id;
    expect(business.googleReviewUrl).toBe(google);
    expect(business.instagramUrl).toBe(instagram);
    expect(business.whatsappNumber).toBe("919876543210");
    expect(Buffer.from(business.logoDataUrl.split(",")[1], "base64").length).toBeLessThanOrEqual(60 * 1024);
    const keys = ["name", "slug", "category", "tagline", "googleReviewUrl", "placeId", "instagramUrl", "whatsappNumber", "whatsappMessage", "logoDataUrl", "brandColor", "accentColor", "theme", "isActive"];
    payload = Object.fromEntries(keys.map((key) => [key, business[key]]));
    await expect(page.getByRole("heading", { name: "Your business is live" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Share & NFC" })).toBeVisible();
    expect(new URL(page.url()).pathname).toBe("/admin/businesses/new");
    await waitForQr(page);
    if (await page.getByRole("button", { name: "Dismiss notification" }).isVisible()) await page.getByRole("button", { name: "Dismiss notification" }).click();
    await page.screenshot({ caret: "initial", path: "screenshots/business-live.png", fullPage: true, style: fullCaptureStyle });
    await page.locator("#share-nfc").screenshot({ caret: "initial", path: "screenshots/share-nfc-desktop.png" });
    const publicLink = `${publicOrigin}/r/${slug}`;
    await expect(page.getByTestId("public-share-link")).toHaveText(publicLink);
    await page.getByRole("button", { name: "Copy link", exact: true }).click();
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(publicLink);
    await page.getByRole("button", { name: "Copy NFC link", exact: true }).click();
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(`${publicLink}?src=nfc`);
    await page.getByRole("button", { name: "Copy QR link", exact: true }).click();
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(`${publicLink}?src=qr`);
    const defaultShare = `Hi! Please share your feedback for Willow Coffee on Google. It takes only 10 seconds: ${publicLink}`;
    const share = page.getByRole("link", { name: "Share on WhatsApp", exact: true });
    expect(await share.getAttribute("href")).toBe(`https://wa.me/?text=${encodeURIComponent(defaultShare)}`);
    const customMessage = `A little feedback means a lot & we'd love yours: ${publicLink}`;
    await page.getByLabel(/A message worth sharing/).fill(customMessage);
    expect(new URL((await share.getAttribute("href"))!).searchParams.get("text")).toBe(customMessage);
    await page.evaluate(() => Object.defineProperty(navigator, "share", { value: undefined, configurable: true }));
    await page.getByRole("button", { name: "Share…", exact: true }).click();
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(customMessage);
    await page.evaluate(() => Object.defineProperty(navigator, "share", { configurable: true, value: async (data: ShareData) => { (globalThis as unknown as { sharedData: ShareData }).sharedData = data; } }));
    await page.getByRole("button", { name: "Share…", exact: true }).click();
    expect(await page.evaluate(() => (globalThis as unknown as { sharedData: ShareData }).sharedData.text)).toBe(customMessage);
    const pngResponse = await owner.request.get(`/api/admin/qr/business/${businessId}?format=png&size=1024`);
    expect(pngResponse.status()).toBe(200);
    const qr = decodePng(await pngResponse.body());
    expect(qr.png.width).toBe(1024);
    expect(qr.png.height).toBe(1024);
    expect(qr.decoded).toBe(`${publicLink}?src=qr`);
    const small = await owner.request.get(`/api/admin/qr/business/${businessId}?format=png&size=512`);
    expect(decodePng(await small.body()).png.width).toBe(512);
    const svg = await owner.request.get(`/api/admin/qr/business/${businessId}?format=svg`);
    expect(svg.headers()["content-type"]).toBe("image/svg+xml");
    expect(await svg.text()).toContain("<svg");
  });

  test("public links, non-blocking click analytics, QR/NFC sources, and edit safety", async () => {
    const customer = await owner.newPage();
    const consoleErrors: string[] = [];
    customer.on("pageerror", (error) => consoleErrors.push(error.message));
    await customer.goto(`/r/${slug}?src=qr`);
    await expect(customer).toHaveTitle("Willow Coffee · Leave us a review");
    expect(await customer.locator('meta[property="og:title"]').getAttribute("content")).toBe("Willow Coffee · Leave us a review");
    expect(await customer.locator('meta[property="og:image"]').getAttribute("content")).toContain(`/api/logo/${slug}`);
    for (const [name, destination] of [["Rate us on Google", google], ["Follow on Instagram", instagram], ["Chat on WhatsApp", whatsapp]]) {
      const anchor = customer.getByRole("link", { name: new RegExp(name) });
      await expect(anchor).toHaveAttribute("href", destination);
      await expect(anchor).toHaveAttribute("target", "_blank");
      await expect(anchor).toHaveAttribute("rel", "noopener noreferrer");
      const popup = customer.waitForEvent("popup");
      await anchor.click();
      const outbound = await popup;
      await outbound.waitForURL(destination);
      await outbound.close();
    }
    await customer.goto(`/r/${slug}?src=nfc`);
    const nfcPopup = customer.waitForEvent("popup");
    await customer.getByRole("link", { name: /Rate us on Google/ }).click();
    await (await nfcPopup).close();
    await customer.goto(`/r/${slug}?src=something-else`);
    // Exercise the keepalive fetch fallback when sendBeacon isn't available.
    await customer.evaluate(() => Object.defineProperty(navigator, "sendBeacon", { value: undefined, configurable: true }));
    const otherPopup = customer.waitForEvent("popup");
    await customer.getByRole("link", { name: /Chat on WhatsApp/ }).click();
    await (await otherPopup).close();
    await expect.poll(() => db.event.count({ where: { businessId, type: "view" } })).toBe(3);
    await expect.poll(() => db.event.count({ where: { businessId, type: "google" } })).toBe(2);
    await expect.poll(() => db.event.count({ where: { businessId, type: "instagram" } })).toBe(1);
    await expect.poll(() => db.event.count({ where: { businessId, type: "whatsapp" } })).toBe(2);
    for (const source of ["qr", "nfc", "link"] as const) expect(await db.event.count({ where: { businessId, type: "view", source } })).toBe(1);
    await page.goto(`/admin/businesses/${businessId}`);
    await expect(page.getByTestId("stat-view")).toHaveText("3");
    await expect(page.getByTestId("stat-google")).toHaveText("2");
    await expect(page.getByTestId("stat-instagram")).toHaveText("1");
    await expect(page.getByTestId("stat-whatsapp")).toHaveText("2");
    for (const source of ["qr", "nfc", "link"]) await expect(page.getByTestId(`source-${source}`)).toContainText("1");
    await expect(page.getByLabel("Your page link")).toBeDisabled();
    await page.getByRole("button", { name: "Unlock", exact: true }).click();
    await expect(page.getByRole("dialog")).toContainText("Changing the link will break QR codes and NFC cards that are already printed or written.");
    await page.getByRole("button", { name: "Cancel", exact: true }).click();
    await expect(page.getByLabel("Your page link")).toBeDisabled();
    await page.getByRole("button", { name: "Unlock", exact: true }).click();
    await page.getByRole("button", { name: "Unlock link", exact: true }).click();
    await expect(page.getByLabel("Your page link")).toBeEnabled();
    await updateBusiness({ instagramUrl: null });
    await customer.reload();
    await expect(customer.locator(".social-link")).toHaveCount(2);
    await expect(customer.getByRole("link", { name: /Chat on WhatsApp/ })).toBeVisible();
    await updateBusiness({ instagramUrl: instagram, whatsappNumber: null });
    await customer.reload();
    await expect(customer.locator(".social-link")).toHaveCount(2);
    await expect(customer.getByRole("link", { name: /Follow on Instagram/ })).toBeVisible();
    await updateBusiness({ instagramUrl: null, whatsappNumber: null });
    await customer.reload();
    await expect(customer.locator(".social-link")).toHaveCount(1);
    await updateBusiness({ instagramUrl: instagram, whatsappNumber: "919876543210" });
    const pause = await owner.request.patch(`/api/admin/businesses/${businessId}`, { data: { isActive: false }, headers: { Origin: origin } });
    expect(pause.status()).toBe(200);
    await customer.reload();
    await expect(customer.getByRole("heading", { name: "We'll be back soon" })).toBeVisible();
    await expect(customer.locator(".social-link")).toHaveCount(0);
    await owner.request.patch(`/api/admin/businesses/${businessId}`, { data: { isActive: true }, headers: { Origin: origin } });
    const missing = await customer.goto(`/r/unknown-${run}`);
    expect(missing!.status()).toBe(404);
    await expect(customer.getByRole("heading", { name: "A little lost?" })).toBeVisible();
    const duplicate = await owner.request.post("/api/admin/businesses", { data: payload, headers: { Origin: origin } });
    expect(duplicate.status()).toBe(409);
    expect((await duplicate.json()).fields.slug).toBeTruthy();
    const reserved = await owner.request.get("/api/admin/slugs?slug=admin");
    expect(reserved.status()).toBe(400);
    await customer.goto(`/r/${slug}`);
    await customer.route("**/api/events", (route) => route.abort());
    const untrackedPopup = customer.waitForEvent("popup");
    await customer.getByRole("link", { name: /Rate us on Google/ }).click();
    const untracked = await untrackedPopup;
    await untracked.waitForURL(google);
    await untracked.close();
    expect(consoleErrors).toEqual([]);
    await customer.close();
  });

  test("generate three cards, reassign instantly, deactivate, override, and decode the ZIP", async () => {
    await page.goto("/admin/cards");
    await page.getByLabel("How many?", { exact: true }).fill("3");
    await page.getByLabel("Label prefix", { exact: false }).fill(`E2E ${run}`);
    const generated = page.waitForResponse((response) => response.url().endsWith("/api/admin/cards") && response.request().method() === "POST");
    await page.getByRole("button", { name: "Generate cards", exact: true }).click();
    const response = await generated;
    expect(response.status()).toBe(201);
    const { cards } = await response.json() as { cards: { id: string; code: string }[] };
    cardIds = cards.map((card) => card.id);
    codes = cards.map((card) => card.code);
    expect(new Set(codes).size).toBe(3);
    for (const code of codes) expect(code).toMatch(/^[23456789abcdefghjkmnpqrstuvwxyz]{7}$/);
    const first = cards[0];
    const row = page.getByTestId(`card-${first.code}`);
    await row.getByRole("button", { name: `Assigned business for ${first.code}` }).click();
    await page.getByRole("combobox", { name: `Search business for ${first.code}` }).fill("Willow");
    await row.getByRole("option", { name: "Willow Coffee", exact: true }).click();
    await expect(row.getByRole("button", { name: `Assigned business for ${first.code}` })).toHaveText("Willow Coffee");
    let redirect = await owner.request.get(`/q/${first.code}`, { maxRedirects: 0 });
    expect(redirect.status()).toBe(302);
    expect(redirect.headers().location).toBe(`${publicOrigin}/r/${slug}?src=qr`);
    expect(redirect.headers()["cache-control"]).toContain("no-store");
    const customer = await owner.newPage();
    await customer.goto(`/q/${first.code}`);
    await expect(customer).toHaveURL(`${publicOrigin}/r/${slug}?src=qr`);
    await row.getByRole("button", { name: `Assigned business for ${first.code}` }).click();
    await page.getByRole("combobox", { name: `Search business for ${first.code}` }).fill("Bloom");
    await row.getByRole("option", { name: "The Bloom Studio", exact: true }).click();
    await expect(row.getByRole("button", { name: `Assigned business for ${first.code}` })).toHaveText("The Bloom Studio");
    redirect = await owner.request.get(`/q/${first.code}?src=nfc`, { maxRedirects: 0 });
    expect(redirect.status()).toBe(302);
    expect(redirect.headers().location).toBe(`${publicOrigin}/r/demo-bloom-studio?src=nfc`);
    await customer.goto(`/q/${first.code}`);
    await expect(customer).toHaveURL(`${publicOrigin}/r/demo-bloom-studio?src=qr`);
    const label = row.getByLabel(`Label for ${first.code}`);
    await label.fill("Counter 01"); await label.blur();
    await expect.poll(async () => (await db.card.findUniqueOrThrow({ where: { id: first.id } })).label).toBe("Counter 01");
    expect((await db.card.findUniqueOrThrow({ where: { id: first.id } })).businessId).toBeTruthy();
    const custom = row.getByLabel(`Custom URL for ${first.code}`);
    await custom.fill("https://example.com/hello?from=card"); await custom.blur();
    await expect(row.getByText("Takes priority over the business")).toBeVisible();
    redirect = await owner.request.get(`/q/${first.code}`, { maxRedirects: 0 });
    expect(redirect.headers().location).toBe("https://example.com/hello?from=card");
    await custom.fill(""); await custom.blur();
    await expect(row.getByText("Optional · https links only")).toBeVisible();
    await row.getByRole("switch", { name: `Active card ${first.code}` }).click();
    await expect(row.getByRole("switch", { name: `Active card ${first.code}` })).toHaveAttribute("aria-checked", "false");
    await customer.goto(`/q/${first.code}`);
    await expect(customer.getByRole("heading", { name: "This card is not active." })).toBeVisible();
    await row.getByRole("switch", { name: `Active card ${first.code}` }).click();
    await expect(row.getByRole("switch", { name: `Active card ${first.code}` })).toHaveAttribute("aria-checked", "true");
    for (const card of cards.slice(1)) {
      await customer.goto(`/q/${card.code}`);
      await expect(customer.getByRole("heading", { name: "This card has not been set up yet." })).toBeVisible();
    }
    const unknown = await owner.request.get("/q/ooooooo", { maxRedirects: 0 });
    expect(unknown.status()).toBe(404);
    expect(await unknown.text()).toContain("This card is not active.");
    // Restore the first card to the new business before verifying the printed links.
    await row.getByRole("button", { name: `Assigned business for ${first.code}` }).click();
    await page.getByRole("combobox", { name: `Search business for ${first.code}` }).fill("Willow");
    await row.getByRole("option", { name: "Willow Coffee", exact: true }).click();
    await expect(row.getByRole("button", { name: `Assigned business for ${first.code}` })).toHaveText("Willow Coffee");
    await row.getByRole("button", { name: `Copy NFC link for ${first.code}` }).click();
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(`${publicOrigin}/q/${first.code}?src=nfc`);
    const downloadPromise = page.waitForEvent("download");
    await page.getByRole("button", { name: "Download all QR codes", exact: true }).click();
    const download = await downloadPromise;
    expect(download.suggestedFilename()).toBe("reviewlink-card-qr-codes.zip");
    const zipped = await readFile((await download.path())!);
    const archive = await JSZip.loadAsync(zipped);
    for (const code of codes) {
      const entry = archive.file(`${code}.png`);
      expect(entry).not.toBeNull();
      const qr = decodePng(await entry!.async("nodebuffer"));
      expect(qr.png.width).toBe(1024);
      expect(qr.png.height).toBe(1024);
      expect(qr.decoded).toBe(`${publicOrigin}/q/${code}?src=qr`);
    }
    const single = await owner.request.get(`/api/admin/qr/card/${first.id}?format=png&size=1024`);
    expect(decodePng(await single.body()).decoded).toBe(`${publicOrigin}/q/${first.code}?src=qr`);
    const svg = await owner.request.get(`/api/admin/qr/card/${first.id}?format=svg`);
    expect(await svg.text()).toContain("<svg");
    await expect.poll(() => db.event.count({ where: { cardId: first.id, type: "card_scan" } })).toBeGreaterThan(3);
    await page.reload();
    await page.screenshot({ caret: "initial", path: "screenshots/cards-desktop.png", fullPage: true, style: fullCaptureStyle });
    await page.goto(`/admin/businesses/${businessId}`);
    await expect(page.getByRole("heading", { name: "Connected cards" })).toBeVisible();
    await expect(page.getByRole("link", { name: new RegExp(first.code) })).toBeVisible();
    await expect(page.getByRole("link", { name: "Assign a card", exact: true })).toHaveAttribute("href", `/admin/cards?assign=${businessId}`);
    await customer.close();
  });

  test("responsive screenshots in both themes, mobile admin, and no-JavaScript anchors", async ({ browser }) => {
    const customer = await owner.newPage();
    const errors: string[] = [];
    customer.on("pageerror", (error) => errors.push(error.message));
    page.on("pageerror", (error) => errors.push(error.message));
    for (const target of [customer, page]) target.on("console", (entry) => { if (entry.type() === "error") errors.push(entry.text()); });
    await customer.emulateMedia({ reducedMotion: "reduce" });
    for (const theme of ["light", "dark"] as const) {
      await page.goto(`/admin/businesses/${businessId}`);
      await page.getByRole("button", { name: `${theme} theme`, exact: true }).click();
      const save = page.waitForResponse((response) => response.url().endsWith(`/api/admin/businesses/${businessId}`) && response.request().method() === "PUT");
      await page.getByRole("button", { name: "Save changes", exact: true }).click();
      expect((await save).status()).toBe(200);
      payload.theme = theme;
      for (const width of [360, 390, 1280]) {
        await customer.setViewportSize({ width, height: width < 600 ? 844 : 900 });
        await customer.goto(`/r/${slug}`);
        await expect(customer.locator(".public-stage")).toHaveAttribute("data-theme", theme);
        await expect(customer.locator(".social-link")).toHaveCount(3);
        await assertNoOverflow(customer);
        await assertPublicTextContrast(customer);
        for (const button of await customer.locator(".social-link").all()) expect((await button.boundingBox())!.height).toBeGreaterThanOrEqual(64);
        expect(await customer.locator(".ambient-blob").first().evaluate((element) => getComputedStyle(element).animationName)).toBe("none");
        await customer.screenshot({ caret: "initial", path: `screenshots/public-${theme}-${width}.png`, fullPage: true, animations: "disabled" });
      }
    }
    await customer.setViewportSize({ width: 320, height: 740 });
    await customer.reload(); await assertNoOverflow(customer);
    await updateBusiness({ theme: "light" });
    const noJs = await browser.newContext({ baseURL: origin, javaScriptEnabled: false, viewport: { width: 390, height: 844 } });
    const plain = await noJs.newPage();
    await plain.goto(`/r/${slug}?src=nfc`);
    await expect(plain.getByRole("link", { name: /Rate us on Google/ })).toBeVisible();
    await expect(plain.getByRole("link", { name: /Rate us on Google/ })).toHaveAttribute("href", google);
    expect(await plain.locator(".social-link").first().evaluate((element) => getComputedStyle(element).opacity)).toBe("1");
    await noJs.close();
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(`/admin/businesses/${businessId}`);
    await waitForQr(page);
    await assertNoOverflow(page);
    await page.locator("#share-nfc").screenshot({ caret: "initial", path: "screenshots/share-nfc-mobile.png", style: fullCaptureStyle });
    await page.goto("/admin/businesses/new");
    await page.getByLabel("Business name", { exact: true }).fill("Willow Coffee");
    await page.getByLabel("Tagline", { exact: false }).fill("Coffee, community & a little everyday joy.");
    await page.getByLabel("Instagram", { exact: false }).fill("@willowcoffee");
    await page.getByLabel("WhatsApp number", { exact: false }).fill("9876543210");
    await assertNoOverflow(page);
    await page.screenshot({ caret: "initial", path: "screenshots/add-business-mobile.png", fullPage: true, style: fullCaptureStyle });
    await page.getByRole("button", { name: "Preview", exact: true }).click();
    await expect(page.locator(".phone-frame")).toBeVisible();
    await assertNoOverflow(page);
    await page.screenshot({ caret: "initial", path: "screenshots/live-preview-mobile.png", fullPage: true, style: fullCaptureStyle });
    await page.goto("/admin/cards");
    await assertNoOverflow(page);
    await page.screenshot({ caret: "initial", path: "screenshots/cards-mobile.png", fullPage: true, style: fullCaptureStyle });
    await page.goto("/admin");
    await assertNoOverflow(page);
    await page.screenshot({ caret: "initial", path: "screenshots/dashboard-mobile.png", fullPage: true, style: fullCaptureStyle });
    await page.setViewportSize({ width: 1440, height: 1000 });
    expect(errors).toEqual([]);
    await customer.close();
  });

  test("admin authorization, same-origin writes, validation, throttling, and password rotation", async ({ browser }) => {
    const guest = await browser.newContext({ baseURL: origin });
    const guestPage = await guest.newPage();
    await guestPage.goto("/admin/cards");
    await expect(guestPage).toHaveURL(`${origin}/admin/login`);
    for (const route of ["/api/admin/businesses", "/api/admin/cards", "/api/admin/cards/qr.zip", `/api/admin/qr/card/${cardIds[0]}?format=png`]) expect((await guest.request.get(route)).status()).toBe(401);
    const crossOrigin = await owner.request.post("/api/admin/cards", { data: { quantity: 1 }, headers: { Origin: "https://not-your-workspace.example" } });
    expect(crossOrigin.status()).toBe(403);
    for (const customUrl of ["http://example.com", "javascript:alert(1)"]) {
      const invalid = await owner.request.patch(`/api/admin/cards/${cardIds[0]}`, { data: { customUrl }, headers: { Origin: origin } });
      expect(invalid.status()).toBe(400);
    }
    const insecureGoogle = await owner.request.put(`/api/admin/businesses/${businessId}`, { data: { ...payload, googleReviewUrl: "http://google.com" }, headers: { Origin: origin } });
    expect(insecureGoogle.status()).toBe(400);
    const invalidInstagram = await owner.request.put(`/api/admin/businesses/${businessId}`, { data: { ...payload, instagramUrl: "https://example.com/not-instagram" }, headers: { Origin: origin } });
    expect(invalidInstagram.status()).toBe(400);
    const tooMany = await owner.request.post("/api/admin/cards", { data: { quantity: 201 }, headers: { Origin: origin } });
    expect(tooMany.status()).toBe(400);
    const unknownEvent = await guest.request.post("/api/events", { data: { slug: `unknown-${run}`, type: "google", source: "qr" } });
    expect(unknownEvent.status()).toBe(204);
    const invalidEvent = await guest.request.post("/api/events", { data: { slug, type: "view", source: "qr" } });
    expect(invalidEvent.status()).toBe(400);
    for (let attempt = 0; attempt < 5; attempt++) {
      const failed = await guest.request.post("/api/auth/login", { data: { email, password: "This is not the owner password" }, headers: { Origin: origin, "x-forwarded-for": `${testAddress}:1` } });
      expect(failed.status()).toBe(401);
    }
    const limited = await guest.request.post("/api/auth/login", { data: { email, password }, headers: { Origin: origin, "x-forwarded-for": `${testAddress}:1` } });
    expect(limited.status()).toBe(429);
    expect(limited.headers()["retry-after"]).toBe("600");
    const oldSession = await browser.newContext({ baseURL: origin, storageState: await owner.storageState() });
    const temporaryPassword = `Temporary-${randomBytes(16).toString("hex")}`;
    await page.goto("/admin/settings");
    await page.getByLabel("Current password", { exact: true }).fill(password);
    await page.getByLabel("New password", { exact: true }).fill(temporaryPassword);
    await page.getByLabel("Confirm new password", { exact: true }).fill(temporaryPassword);
    await page.getByRole("button", { name: "Update password", exact: true }).click();
    await expect(page.getByText("Password changed. Other sessions are now signed out.")).toBeVisible();
    expect((await oldSession.request.get("/api/admin/businesses")).status()).toBe(401);
    await oldSession.close();
    await page.getByRole("button", { name: "Logout", exact: true }).click();
    await expect(page).toHaveURL(`${origin}/admin/login`);
    await page.getByLabel("Email address").fill(email);
    await page.getByLabel("Password", { exact: true }).fill(temporaryPassword);
    await page.getByRole("button", { name: "Sign in to your workspace" }).click();
    await expect(page).toHaveURL(`${origin}/admin`);
    const restore = await owner.request.post("/api/admin/password", { data: { currentPassword: temporaryPassword, newPassword: password, confirmPassword: password }, headers: { Origin: origin } });
    expect(restore.status()).toBe(200);
    const robots = await guest.request.get("/robots.txt");
    expect(await robots.text()).toContain("Disallow: /admin");
    expect(await robots.text()).toContain("Disallow: /api");
    const publicPage = await guest.request.get(`/r/${slug}`);
    expect(publicPage.headers()["x-content-type-options"]).toBe("nosniff");
    expect(publicPage.headers()["referrer-policy"]).toBe("strict-origin-when-cross-origin");
    await guest.close();
  });

  test("delete confirmations remove cards and cascade business statistics", async () => {
    await page.goto("/admin/cards");
    const code = codes[2];
    await page.getByRole("button", { name: `Delete card ${code}`, exact: true }).click();
    await expect(page.getByRole("dialog")).toContainText("will stop working permanently");
    await page.getByRole("button", { name: "Cancel", exact: true }).click();
    await expect(page.getByTestId(`card-${code}`)).toBeVisible();
    await page.getByRole("button", { name: `Delete card ${code}`, exact: true }).click();
    await page.getByRole("button", { name: "Delete card", exact: true }).click();
    await expect(page.getByTestId(`card-${code}`)).toHaveCount(0);
    await page.goto(`/admin/businesses/${businessId}`);
    await page.getByRole("button", { name: "Delete business", exact: true }).click();
    await expect(page.getByRole("dialog")).toContainText("all of its statistics");
    await page.getByRole("dialog").getByRole("button", { name: "Delete business", exact: true }).click();
    await expect(page).toHaveURL(`${origin}/admin`);
    expect(await db.business.findUnique({ where: { id: businessId } })).toBeNull();
    expect(await db.event.count({ where: { businessId } })).toBe(0);
    expect((await db.card.findUniqueOrThrow({ where: { id: cardIds[0] } })).businessId).toBeNull();
    expect(ownerConsoleErrors).toEqual([]);
  });
});
