import { z } from "zod";
import { CATEGORIES, DEFAULT_MESSAGE, isHttpsUrl, normalizeInstagram, RESERVED_SLUGS } from "./utils";

export const idSchema = z.string().cuid("That item could not be found.");
export const slugSchema = z.string().trim().min(2, "Use at least 2 characters.").max(60, "Keep your link under 60 characters.")
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Use lowercase letters, numbers and single hyphens.")
  .refine((value) => !RESERVED_SLUGS.has(value), "That link is reserved. Please choose another.");
const optionalText = (max: number) => z.string().trim().max(max).nullable().optional().transform((value) => value === undefined ? undefined : value || null);
const optionalHttps = z.string().trim().max(2048).nullable().optional()
  .refine((value) => !value || isHttpsUrl(value), "Use a complete https:// link.")
  .transform((value) => value === undefined ? undefined : value || null);

export const businessSchema = z.object({
  name: z.string().trim().min(2, "What is your business called? Use at least 2 characters.").max(80, "Keep the name under 80 characters."),
  slug: slugSchema,
  category: z.enum(CATEGORIES).default("other"),
  tagline: z.string().trim().max(120, "Keep your tagline under 120 characters.").default(""),
  googleReviewUrl: z.string().trim().max(2048).default("").refine((value) => !value || isHttpsUrl(value), "Your Google link must start with https://."),
  placeId: optionalText(255).refine((value) => !value || /^[A-Za-z0-9_-]+$/.test(value), "That Place ID does not look right. Copy just the ID, not a URL."),
  instagramUrl: z.string().trim().max(2048).nullable().optional()
    .refine((value) => !value || !!normalizeInstagram(value), "Enter an Instagram @handle or a full https:// Instagram profile link.")
    .transform((value) => value ? normalizeInstagram(value) : null),
  whatsappNumber: z.string().trim().nullable().optional()
    .refine((value) => !value || /^[1-9]\d{6,14}$/.test(value), "Use 7–15 digits, including your country code.")
    .transform((value) => value || null),
  whatsappMessage: z.string().trim().max(1000, "Keep the message under 1,000 characters.").default(DEFAULT_MESSAGE).transform((value) => value || DEFAULT_MESSAGE),
  logoDataUrl: z.string().max(82_000, "Please choose a smaller logo (60 KB after compression).")
    .regex(/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/]+={0,2}$/, "Please upload a PNG, JPG or WEBP logo.")
    .nullable().optional().transform((value) => value || null),
  brandColor: z.string().regex(/^#[0-9a-fA-F]{6}$/, "Choose a valid brand color.").default("#6d5dfc"),
  accentColor: z.string().regex(/^#[0-9a-fA-F]{6}$/, "Choose a valid accent color.").default("#8ce4c2"),
  theme: z.enum(["light", "dark"]).default("light"),
  isActive: z.boolean().default(true),
}).strict().superRefine((data, ctx) => {
  if (!data.googleReviewUrl && !data.placeId) ctx.addIssue({ code: "custom", path: ["googleReviewUrl"], message: "Add your Google review link or a Google Place ID." });
}).transform((data) => ({ ...data, googleReviewUrl: data.googleReviewUrl || `https://search.google.com/local/writereview?placeid=${encodeURIComponent(data.placeId!)}` }));

export const loginSchema = z.object({
  email: z.string().trim().email("Please enter a valid email address.").max(254).transform((v) => v.toLowerCase()),
  password: z.string().min(1, "Please enter your password.").max(256),
}).strict();

export const passwordSchema = z.object({
  currentPassword: z.string().min(1, "Enter your current password.").max(256),
  newPassword: z.string().min(12, "Use at least 12 characters for your new password.").max(72, "Use no more than 72 characters."),
  confirmPassword: z.string().max(72),
}).strict().refine((data) => data.newPassword === data.confirmPassword, { path: ["confirmPassword"], message: "The new passwords do not match." })
  .refine((data) => data.currentPassword !== data.newPassword, { path: ["newPassword"], message: "Choose a different password from your current one." })
  .refine((data) => new TextEncoder().encode(data.newPassword).length <= 72, { path: ["newPassword"], message: "Keep the password under 72 bytes for secure password hashing." });

export const eventSchema = z.object({
  slug: slugSchema,
  type: z.enum(["google", "instagram", "whatsapp", "custom"]),
  source: z.enum(["qr", "nfc", "link"]),
  linkId: idSchema.optional(),
}).strict().superRefine((data, ctx) => {
  // A custom click is only meaningful when it names the extra link that was tapped.
  if (data.type === "custom" && !data.linkId) ctx.addIssue({ code: "custom", path: ["linkId"], message: "That link could not be verified." });
  if (data.type !== "custom" && data.linkId) ctx.addIssue({ code: "custom", path: ["linkId"], message: "That link could not be verified." });
});

export const LINK_TYPES = ["website", "facebook", "menu", "youtube", "x", "linkedin", "telegram", "maps", "call", "email", "other"] as const;
export const MAX_CUSTOM_LINKS = 10;
const phonePattern = /^\+?[0-9][0-9\s().-]{4,24}$/;
const emailPattern = /^[^\s@]+@[^\s@]+\.[A-Za-z]{2,}$/;

/** Turns an admin-entered phone number into a safe tel: destination. */
export function telHref(value: string) {
  const digits = value.replace(/[^\d+]/g, "").replace(/(?!^)\+/g, "");
  return `tel:${digits}`;
}

export const customLinkSchema = z.object({
  id: idSchema.optional(),
  type: z.enum(LINK_TYPES),
  label: z.string().trim().min(1, "Give this link a short label.").max(40, "Keep the label under 40 characters."),
  url: z.string().trim().min(1, "Add a destination for this link.").max(500, "Keep this link under 500 characters."),
  isActive: z.boolean().default(true),
}).strict().superRefine((data, ctx) => {
  if (data.type === "call") {
    if (!phonePattern.test(data.url)) ctx.addIssue({ code: "custom", path: ["url"], message: "Enter a phone number, for example +91 98765 43210." });
    return;
  }
  if (data.type === "email") {
    if (!emailPattern.test(data.url)) ctx.addIssue({ code: "custom", path: ["url"], message: "Enter an email address, for example hello@yourbusiness.com." });
    return;
  }
  if (!isHttpsUrl(data.url)) ctx.addIssue({ code: "custom", path: ["url"], message: "Use a complete https:// link." });
}).transform((data) => ({
  ...data,
  url: data.type === "call" ? telHref(data.url) : data.type === "email" ? `mailto:${data.url}` : data.url,
}));

export const customLinkListSchema = z.object({
  links: z.array(customLinkSchema).max(MAX_CUSTOM_LINKS, `You can add up to ${MAX_CUSTOM_LINKS} extra links.`),
}).strict();

export const activeSchema = z.object({ isActive: z.boolean() }).strict();
export const slugQuerySchema = z.object({ slug: slugSchema, excludeId: idSchema.optional() }).strict();
export const generateCardsSchema = z.object({ quantity: z.number().int().min(1).max(200), labelPrefix: z.string().trim().max(60).optional() }).strict();
export const cardCodeSchema = z.string().regex(/^[23456789abcdefghjkmnpqrstuvwxyz]{7}$/);
export const cardPatchSchema = z.object({
  label: optionalText(80),
  businessId: idSchema.nullable().optional(),
  customUrl: optionalHttps,
  isActive: z.boolean().optional(),
}).strict().refine((data) => Object.values(data).some((value) => value !== undefined), "There are no changes to save.");
export const qrParamsSchema = z.object({ kind: z.enum(["business", "card"]), id: idSchema }).strict();
export const qrQuerySchema = z.object({
  format: z.enum(["png", "svg"]).default("png"),
  size: z.coerce.number().refine((value) => [256, 512, 1024, 2048].includes(value), "Choose 256, 512, 1024 or 2048 pixels.").default(1024),
  download: z.enum(["0", "1"]).default("1"),
}).strict();
export const cardListQuerySchema = z.object({ businessId: idSchema.optional() }).strict();
export const emptyQuerySchema = z.object({}).strict();
