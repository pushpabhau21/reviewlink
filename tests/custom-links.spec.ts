import "dotenv/config";
import { test, expect, type BrowserContext, type Page } from "@playwright/test";
import { PrismaClient } from "@prisma/client";
import { randomBytes } from "node:crypto";

const db = new PrismaClient();
const origin = process.env.TEST_BASE_URL || "http://localhost:3000";
const run = Date.now().toString(36);
const testAddress = `2001:db8:${randomBytes(2).toString("hex")}:${randomBytes(2).toString("hex")}::7`;
const slug = `custom-links-${run}`;
const email = process.env.ADMIN_EMAIL!;
const password = process.env.ADMIN_PASSWORD!;
let owner: BrowserContext;
let page: Page;
let businessId = "";
let created = false;

test.describe.serial("ReviewLink — admin-customizable extra links", () => {
  test.beforeAll(async ({ browser }) => {
    if (!email || !password) throw new Error("Set ADMIN_EMAIL and ADMIN_PASSWORD and seed a disposable development database before running tests.");
    if (!["localhost", "127.0.0.1"].includes(new URL(origin).hostname)) throw new Error("These tests create and delete a business. Run them against a local, disposable development instance only.");
    owner = await browser.newContext({ baseURL: origin, viewport: { width: 1440, height: 1000 }, extraHTTPHeaders: { "x-forwarded-for": testAddress } });
    // Outbound destinations are intercepted so the test never leaves the machine.
    await owner.route(/https:\/\/(www\.example\.com|example\.com)\//, (route) => route.fulfill({ status: 200, contentType: "text/html", body: "<!doctype html><title>Test destination</title><p>Outbound destination verified locally.</p>" }));
    page = await owner.newPage();
  });

  test.afterAll(async () => {
    if (created && businessId) await db.business.deleteMany({ where: { id: businessId } });
    await owner?.close();
    await db.$disconnect();
  });

  test("owner adds, reorders, hides and deletes extra links, and customers can tap them", async ({ browser }) => {
    await page.goto("/admin/login");
    await page.getByLabel("Email address").fill(email);
    await page.getByLabel("Password", { exact: true }).fill(password);
    await page.getByRole("button", { name: "Sign in to your workspace" }).click();
    await expect(page).toHaveURL(`${origin}/admin`);

    const response = await owner.request.post("/api/admin/businesses", {
      headers: { Origin: origin },
      data: {
        name: "Willow Extra Links", slug, category: "cafe", tagline: "Coffee, community & a little everyday joy.",
        googleReviewUrl: "https://search.google.com/local/writereview?placeid=ChIJ_CUSTOM_LINKS", placeId: "ChIJ_CUSTOM_LINKS",
        instagramUrl: "https://www.instagram.com/willowcoffee/", whatsappNumber: "919876543210",
        whatsappMessage: "Hi! I just visited Willow Coffee & wanted to connect.",
        logoDataUrl: null, brandColor: "#6d5dfc", accentColor: "#8ce4c2", theme: "light", isActive: true,
      },
    });
    expect(response.status(), await response.text()).toBe(201);
    businessId = (await response.json()).business.id;
    created = true;

    await page.goto(`/admin/businesses/${businessId}`);
    const moreLinks = page.getByRole("heading", { name: "More links" });
    await expect(moreLinks).toBeVisible();
    // The three familiar buttons are unchanged, and no extra button exists yet.
    await expect(page.locator(".phone-frame .social-link")).toHaveCount(3);
    await expect(page.locator(".phone-frame .social-extra")).toHaveCount(0);

    // Add a website link: the type fills in an icon and a default label.
    await page.getByLabel("Link type").selectOption("website");
    await page.getByRole("button", { name: "Add link" }).click();
    await expect(page.getByTestId("custom-link-0")).toBeVisible();
    await expect(page.locator("#link-label-0")).toHaveValue("Visit our website");
    await page.locator("#link-label-0").fill("Our story");
    await page.locator("#link-url-0").fill("https://www.example.com/story");

    // Add a menu and a phone-call link.
    await page.getByLabel("Link type").selectOption("menu");
    await page.getByRole("button", { name: "Add link" }).click();
    await expect(page.locator("#link-label-1")).toHaveValue("See our menu");
    await page.locator("#link-url-1").fill("https://www.example.com/menu");
    await page.getByLabel("Link type").selectOption("call");
    await page.getByRole("button", { name: "Add link" }).click();
    await page.locator("#link-url-2").fill("+91 98765 43210");

    // Insecure links are refused before anything is saved.
    await page.locator("#link-url-0").fill("http://www.example.com/story");
    await expect(page.getByTestId("custom-link-0").getByRole("alert")).toHaveText("Use a complete https:// link.");
    await page.locator("#link-url-0").fill("javascript:alert(1)");
    await expect(page.getByTestId("custom-link-0").getByRole("alert")).toHaveText("Use a complete https:// link.");
    await page.locator("#link-url-0").fill("https://www.example.com/story");

    // The live preview shows them exactly like the other buttons.
    await expect(page.locator(".phone-frame .social-link")).toHaveCount(6);
    await expect(page.locator(".phone-frame .social-extra")).toHaveCount(3);

    await page.getByRole("button", { name: "Save changes" }).click();
    await expect(page.getByText("Your changes are live. Looking good!")).toBeVisible();

    const saved = await owner.request.get(`/api/admin/businesses/${businessId}/links`);
    expect(saved.status()).toBe(200);
    const { links } = await saved.json();
    expect(links.map((link: { type: string; label: string; url: string; sortOrder: number; isActive: boolean }) => [link.type, link.sortOrder, link.isActive])).toEqual([["website", 0, true], ["menu", 1, true], ["call", 2, true]]);
    expect(links[2].url).toBe("tel:+919876543210");

    // The public page renders the extra buttons after the original three, in order.
    const customer = await owner.newPage();
    await customer.goto(`/r/${slug}?src=qr`);
    await expect(customer.locator(".social-link")).toHaveCount(6);
    await expect(customer.locator(".social-link .social-title")).toHaveText(["Rate us on Google", "Follow on Instagram", "Chat on WhatsApp", "Our story", "See our menu", "Call us"]);
    const story = customer.getByRole("link", { name: /Our story/ });
    await expect(story).toHaveAttribute("href", "https://www.example.com/story");
    await expect(story).toHaveAttribute("target", "_blank");
    await expect(story).toHaveAttribute("rel", "noopener noreferrer");
    await expect(customer.getByRole("link", { name: /Call us/ })).toHaveAttribute("href", "tel:+919876543210");

    // Clicking a custom button tracks a custom event for that exact link without blocking navigation.
    const popup = customer.waitForEvent("popup");
    await story.click();
    const outbound = await popup;
    await outbound.waitForURL("https://www.example.com/story");
    await outbound.close();
    await expect.poll(() => db.event.count({ where: { businessId, type: "custom", linkId: links[0].id, source: "qr" } })).toBe(1);

    // Reordering changes the order on the public page.
    await page.getByRole("button", { name: "Move Call up" }).click();
    await page.getByRole("button", { name: "Save changes" }).click();
    await expect(page.getByText("Your changes are live. Looking good!")).toBeVisible();
    await customer.reload();
    await expect(customer.locator(".social-extra .social-title")).toHaveText(["Our story", "Call us", "See our menu"]);

    // Hiding a link removes it from the page and stops that link being counted.
    await page.getByRole("switch", { name: "Menu link is on" }).click();
    await page.getByRole("button", { name: "Save changes" }).click();
    await expect(page.getByText("Your changes are live. Looking good!")).toBeVisible();
    await customer.reload();
    await expect(customer.locator(".social-link")).toHaveCount(5);
    await expect(customer.getByRole("link", { name: /See our menu/ })).toHaveCount(0);
    const hiddenClick = await owner.request.post("/api/events", { data: { slug, type: "custom", source: "link", linkId: links[1].id } });
    expect(hiddenClick.status()).toBe(204);
    await page.waitForTimeout(1500);
    expect(await db.event.count({ where: { businessId, type: "custom", linkId: links[1].id } })).toBe(0);

    // Extra link clicks appear as one extra count in the statistics.
    await page.goto(`/admin/businesses/${businessId}`);
    await expect(page.getByTestId("stat-custom")).toHaveText("1");
    await expect(page.getByTestId("stat-whatsapp")).toHaveText("0");

    // Deleting a link removes it for good.
    await page.getByRole("button", { name: "Delete Call link" }).click();
    await page.getByRole("button", { name: "Save changes" }).click();
    await expect(page.getByText("Your changes are live. Looking good!")).toBeVisible();
    // The hidden Menu link is kept (paused) while the Call link is gone for good.
    expect((await (await owner.request.get(`/api/admin/businesses/${businessId}/links`)).json()).links).toHaveLength(2);
    await customer.reload();
    await expect(customer.locator(".social-link")).toHaveCount(4);
    await customer.close();

    // The links API keeps the same protections as the rest of the admin API.
    const guest = await browser.newContext({ baseURL: origin });
    expect((await guest.request.get(`/api/admin/businesses/${businessId}/links`)).status()).toBe(401);
    expect((await guest.request.put(`/api/admin/businesses/${businessId}/links`, { data: { links: [] }, headers: { Origin: origin } })).status()).toBe(401);
    await guest.close();
    const crossOrigin = await owner.request.put(`/api/admin/businesses/${businessId}/links`, { data: { links: [] }, headers: { Origin: "https://not-your-workspace.example" } });
    expect(crossOrigin.status()).toBe(403);
    for (const url of ["http://www.example.com", "javascript:alert(1)", "data:text/html,<b>x</b>"]) {
      const invalid = await owner.request.put(`/api/admin/businesses/${businessId}/links`, { data: { links: [{ type: "website", label: "Unsafe", url, isActive: true }] }, headers: { Origin: origin } });
      expect(invalid.status(), `Expected ${url} to be rejected`).toBe(400);
    }
    const tooMany = await owner.request.put(`/api/admin/businesses/${businessId}/links`, { data: { links: Array.from({ length: 11 }, (_, index) => ({ type: "website", label: `Link ${index}`, url: "https://www.example.com/", isActive: true })) }, headers: { Origin: origin } });
    expect(tooMany.status()).toBe(400);
    // A saved link survives the round trip unchanged.
    expect((await (await owner.request.get(`/api/admin/businesses/${businessId}/links`)).json()).links[0].label).toBe("Our story");
  });
});
