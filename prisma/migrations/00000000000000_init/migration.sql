-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "public";

-- CreateEnum
CREATE TYPE "PricingType" AS ENUM ('FREE', 'PAID', 'FREEMIUM');

-- CreateEnum
CREATE TYPE "ToolDraftStatus" AS ENUM ('DRAFT', 'APPROVED', 'REJECTED');

-- CreateTable
CREATE TABLE "Tool" (
    "id" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "shortDescription" TEXT NOT NULL,
    "fullDescription" TEXT NOT NULL,
    "pros" TEXT[],
    "cons" TEXT[],
    "pricingType" "PricingType" NOT NULL,
    "pricingNotes" TEXT,
    "freePlanDetails" JSONB,
    "usageGuide" JSONB NOT NULL,
    "useCases" TEXT[],
    "tags" TEXT[],
    "zebrappsRating" INTEGER NOT NULL,
    "outboundUrl" TEXT NOT NULL,
    "imageUrl" TEXT,
    "published" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Tool_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ToolDraft" (
    "id" TEXT NOT NULL,
    "source" TEXT NOT NULL,
    "prompt" TEXT NOT NULL,
    "draftJson" JSONB NOT NULL,
    "status" "ToolDraftStatus" NOT NULL DEFAULT 'DRAFT',
    "toolId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ToolDraft_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ToolViewEvent" (
    "id" TEXT NOT NULL,
    "toolId" TEXT NOT NULL,
    "sessionId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ToolViewEvent_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "OutboundClickEvent" (
    "id" TEXT NOT NULL,
    "toolId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "OutboundClickEvent_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AdminAllowlistEmail" (
    "id" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "AdminAllowlistEmail_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Tool_slug_key" ON "Tool"("slug");

-- CreateIndex
CREATE INDEX "Tool_published_createdAt_idx" ON "Tool"("published", "createdAt");

-- CreateIndex
CREATE INDEX "Tool_pricingType_published_idx" ON "Tool"("pricingType", "published");

-- CreateIndex
CREATE INDEX "ToolDraft_status_createdAt_idx" ON "ToolDraft"("status", "createdAt");

-- CreateIndex
CREATE INDEX "ToolDraft_toolId_idx" ON "ToolDraft"("toolId");

-- CreateIndex
CREATE INDEX "ToolViewEvent_toolId_createdAt_idx" ON "ToolViewEvent"("toolId", "createdAt");

-- CreateIndex
CREATE INDEX "ToolViewEvent_createdAt_idx" ON "ToolViewEvent"("createdAt");

-- CreateIndex
CREATE INDEX "OutboundClickEvent_toolId_createdAt_idx" ON "OutboundClickEvent"("toolId", "createdAt");

-- CreateIndex
CREATE INDEX "OutboundClickEvent_createdAt_idx" ON "OutboundClickEvent"("createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "AdminAllowlistEmail_email_key" ON "AdminAllowlistEmail"("email");

-- AddForeignKey
ALTER TABLE "ToolDraft" ADD CONSTRAINT "ToolDraft_toolId_fkey" FOREIGN KEY ("toolId") REFERENCES "Tool"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ToolViewEvent" ADD CONSTRAINT "ToolViewEvent_toolId_fkey" FOREIGN KEY ("toolId") REFERENCES "Tool"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "OutboundClickEvent" ADD CONSTRAINT "OutboundClickEvent_toolId_fkey" FOREIGN KEY ("toolId") REFERENCES "Tool"("id") ON DELETE CASCADE ON UPDATE CASCADE;
