import "dotenv/config";
import { PrismaClient } from "@prisma/client";
import { hash } from "bcryptjs";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { z } from "zod";

const db = new PrismaClient();
async function seed() {
  const env = z.object({
    ADMIN_EMAIL: z.string().trim().email().transform((value) => value.toLowerCase()),
    ADMIN_PASSWORD: z.string().min(12).refine((value) => Buffer.byteLength(value) <= 72, "Use a password under 72 bytes."),
  }).parse(process.env);
  const existing = await db.adminUser.findFirst();
  if (existing && existing.email !== env.ADMIN_EMAIL) throw new Error("A different owner already exists. Use the original ADMIN_EMAIL; ReviewLink supports one owner only.");
  await db.adminUser.upsert({ where: { email: env.ADMIN_EMAIL }, update: {}, create: { email: env.ADMIN_EMAIL, passwordHash: await hash(env.ADMIN_PASSWORD, 12) } });
  const logo = async (name: string) => `data:image/png;base64,${(await readFile(join(process.cwd(), "public", "images", `${name}-logo.png`))).toString("base64")}`;
  await db.business.upsert({
    where: { slug: "demo-sunday-coffee" }, update: {},
    create: {
      name: "Sunday Coffee", slug: "demo-sunday-coffee", category: "cafe",
      tagline: "Demo business · Good coffee, good company.",
      googleReviewUrl: "https://search.google.com/local/writereview?placeid=DEMO_SUNDAY_COFFEE",
      placeId: "DEMO_SUNDAY_COFFEE", instagramUrl: "https://www.instagram.com/sundaycoffee.demo/",
      whatsappNumber: "919000000000", logoDataUrl: await logo("sunday"),
      brandColor: "#6d5dfc", accentColor: "#8ce4c2", theme: "light",
    },
  });
  await db.business.upsert({
    where: { slug: "demo-bloom-studio" }, update: {},
    create: {
      name: "The Bloom Studio", slug: "demo-bloom-studio", category: "salon",
      tagline: "Demo business · A little self-care, a lot of you.",
      googleReviewUrl: "https://search.google.com/local/writereview?placeid=DEMO_BLOOM_STUDIO",
      placeId: "DEMO_BLOOM_STUDIO", instagramUrl: "https://www.instagram.com/bloomstudio.demo/",
      whatsappNumber: "919000000001", logoDataUrl: await logo("bloom"),
      brandColor: "#b75986", accentColor: "#ecc8df", theme: "light",
    },
  });
  console.log("Owner and two clearly labelled demo businesses are ready. Existing passwords and businesses were not changed.");
}
seed().catch((error) => { console.error(error instanceof z.ZodError ? "Set valid ADMIN_EMAIL and ADMIN_PASSWORD (12+ characters, at most 72 bytes) before seeding." : error.message); process.exitCode = 1; }).finally(() => db.$disconnect());
