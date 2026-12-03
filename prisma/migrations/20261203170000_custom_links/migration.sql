-- AlterEnum
ALTER TYPE "EventType" ADD VALUE 'custom';

-- CreateEnum
CREATE TYPE "LinkType" AS ENUM ('website', 'facebook', 'menu', 'youtube', 'x', 'linkedin', 'telegram', 'maps', 'call', 'email', 'other');

-- CreateTable
CREATE TABLE "CustomLink" (
    "id" TEXT NOT NULL,
    "businessId" TEXT NOT NULL,
    "type" "LinkType" NOT NULL,
    "label" VARCHAR(40) NOT NULL,
    "url" VARCHAR(500) NOT NULL,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "CustomLink_pkey" PRIMARY KEY ("id")
);

-- AlterTable
ALTER TABLE "Event" ADD COLUMN "linkId" TEXT;

-- CreateIndex
CREATE INDEX "CustomLink_businessId_sortOrder_idx" ON "CustomLink"("businessId", "sortOrder");

-- AddForeignKey
ALTER TABLE "CustomLink" ADD CONSTRAINT "CustomLink_businessId_fkey" FOREIGN KEY ("businessId") REFERENCES "Business"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Event" ADD CONSTRAINT "Event_linkId_fkey" FOREIGN KEY ("linkId") REFERENCES "CustomLink"("id") ON DELETE SET NULL ON UPDATE CASCADE;
