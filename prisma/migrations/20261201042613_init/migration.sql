-- CreateEnum
CREATE TYPE "Category" AS ENUM ('cafe', 'restaurant', 'salon', 'clinic', 'gym', 'retail', 'hotel', 'other');

-- CreateEnum
CREATE TYPE "Theme" AS ENUM ('light', 'dark');

-- CreateEnum
CREATE TYPE "EventType" AS ENUM ('view', 'google', 'instagram', 'whatsapp', 'card_scan');

-- CreateEnum
CREATE TYPE "EventSource" AS ENUM ('qr', 'nfc', 'link');

-- CreateTable
CREATE TABLE "AdminUser" (
    "id" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "passwordHash" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "AdminUser_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Business" (
    "id" TEXT NOT NULL,
    "slug" VARCHAR(80) NOT NULL,
    "name" VARCHAR(80) NOT NULL,
    "category" "Category" NOT NULL DEFAULT 'other',
    "tagline" VARCHAR(120) NOT NULL DEFAULT '',
    "googleReviewUrl" TEXT NOT NULL,
    "placeId" TEXT,
    "instagramUrl" TEXT,
    "whatsappNumber" TEXT,
    "whatsappMessage" TEXT NOT NULL DEFAULT 'Hi! I just visited and wanted to connect.',
    "logoDataUrl" TEXT,
    "brandColor" TEXT NOT NULL DEFAULT '#6d5dfc',
    "accentColor" TEXT NOT NULL DEFAULT '#8ce4c2',
    "theme" "Theme" NOT NULL DEFAULT 'light',
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Business_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Card" (
    "id" TEXT NOT NULL,
    "code" VARCHAR(7) NOT NULL,
    "label" VARCHAR(80),
    "businessId" TEXT,
    "customUrl" TEXT,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Card_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Event" (
    "id" TEXT NOT NULL,
    "businessId" TEXT,
    "cardId" TEXT,
    "type" "EventType" NOT NULL,
    "source" "EventSource" NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Event_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "AdminUser_email_key" ON "AdminUser"("email");

-- CreateIndex
CREATE UNIQUE INDEX "Business_slug_key" ON "Business"("slug");

-- CreateIndex
CREATE UNIQUE INDEX "Card_code_key" ON "Card"("code");

-- CreateIndex
CREATE INDEX "Card_businessId_idx" ON "Card"("businessId");

-- CreateIndex
CREATE INDEX "Event_businessId_createdAt_idx" ON "Event"("businessId", "createdAt");

-- CreateIndex
CREATE INDEX "Event_cardId_createdAt_idx" ON "Event"("cardId", "createdAt");

-- CreateIndex
CREATE INDEX "Event_type_createdAt_idx" ON "Event"("type", "createdAt");

-- AddForeignKey
ALTER TABLE "Card" ADD CONSTRAINT "Card_businessId_fkey" FOREIGN KEY ("businessId") REFERENCES "Business"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Event" ADD CONSTRAINT "Event_businessId_fkey" FOREIGN KEY ("businessId") REFERENCES "Business"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Event" ADD CONSTRAINT "Event_cardId_fkey" FOREIGN KEY ("cardId") REFERENCES "Card"("id") ON DELETE SET NULL ON UPDATE CASCADE;
