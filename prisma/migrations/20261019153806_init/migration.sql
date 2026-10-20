-- CreateEnum
CREATE TYPE "LocationType" AS ENUM ('WORLD', 'COUNTRY', 'STATE', 'CITY');

-- CreateEnum
CREATE TYPE "JobType" AS ENUM ('INGEST', 'ARTICLES', 'SUMMARIZE', 'REFRESH_ARTICLES');

-- CreateEnum
CREATE TYPE "JobStatus" AS ENUM ('QUEUED', 'RUNNING', 'SUCCEEDED', 'FAILED');

-- CreateTable
CREATE TABLE "Location" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "path" TEXT NOT NULL,
    "type" "LocationType" NOT NULL,
    "parentId" TEXT,
    "countryCode" TEXT,
    "timezone" TEXT,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "metadata" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Location_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Provider" (
    "key" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "enabled" BOOLEAN NOT NULL DEFAULT false,
    "isMock" BOOLEAN NOT NULL DEFAULT false,
    "homepageUrl" TEXT,
    "coverage" JSONB NOT NULL DEFAULT '{}',
    "periods" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "geographies" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "lastRunAt" TIMESTAMP(3),
    "lastSuccessAt" TIMESTAMP(3),
    "lastError" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Provider_pkey" PRIMARY KEY ("key")
);

-- CreateTable
CREATE TABLE "Trend" (
    "id" TEXT NOT NULL,
    "keyword" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "locationId" TEXT NOT NULL,
    "sourceProvider" TEXT NOT NULL,
    "sourceTrendId" TEXT,
    "sourceUrl" TEXT,
    "sourceMetricLabel" TEXT,
    "searchInterest" DOUBLE PRECISION,
    "trendGrowth" DOUBLE PRECISION,
    "relatedQueries" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "articleCount" INTEGER NOT NULL DEFAULT 0,
    "firstDetectedAt" TIMESTAMP(3) NOT NULL,
    "lastDetectedAt" TIMESTAMP(3) NOT NULL,
    "fetchedAt" TIMESTAMP(3) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Trend_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "TrendSnapshot" (
    "id" TEXT NOT NULL,
    "trendId" TEXT NOT NULL,
    "interestValue" DOUBLE PRECISION NOT NULL,
    "recordedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "TrendSnapshot_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Article" (
    "id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "canonicalUrl" TEXT NOT NULL,
    "publisher" TEXT NOT NULL,
    "author" TEXT,
    "publishedAt" TIMESTAMP(3),
    "extractedText" TEXT,
    "extractedTextRetained" BOOLEAN NOT NULL DEFAULT false,
    "summary" TEXT,
    "contentHash" TEXT NOT NULL,
    "fetchedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "language" TEXT DEFAULT 'en',
    "sourceProvider" TEXT,
    "isHidden" BOOLEAN NOT NULL DEFAULT false,
    "isDemo" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Article_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "TrendArticle" (
    "trendId" TEXT NOT NULL,
    "articleId" TEXT NOT NULL,
    "relevanceScore" DOUBLE PRECISION NOT NULL DEFAULT 0,

    CONSTRAINT "TrendArticle_pkey" PRIMARY KEY ("trendId","articleId")
);

-- CreateTable
CREATE TABLE "TopicInsight" (
    "id" TEXT NOT NULL,
    "trendId" TEXT NOT NULL,
    "explanation" TEXT NOT NULL,
    "whyTrending" TEXT NOT NULL,
    "developments" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "relatedKeywords" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "sourceArticleIds" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "generatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "provider" TEXT NOT NULL DEFAULT 'demo-editorial',
    "model" TEXT,
    "isAiGenerated" BOOLEAN NOT NULL DEFAULT false,
    "isDemo" BOOLEAN NOT NULL DEFAULT true,

    CONSTRAINT "TopicInsight_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "IngestionJob" (
    "id" TEXT NOT NULL,
    "type" "JobType" NOT NULL,
    "status" "JobStatus" NOT NULL DEFAULT 'QUEUED',
    "providerKey" TEXT,
    "triggeredBy" TEXT NOT NULL DEFAULT 'scheduler',
    "stats" JSONB,
    "error" TEXT,
    "attempts" INTEGER NOT NULL DEFAULT 0,
    "maxAttempts" INTEGER NOT NULL DEFAULT 3,
    "runAfter" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "startedAt" TIMESTAMP(3),
    "finishedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "IngestionJob_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SystemStatus" (
    "key" TEXT NOT NULL,
    "value" JSONB NOT NULL,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "SystemStatus_pkey" PRIMARY KEY ("key")
);

-- CreateIndex
CREATE UNIQUE INDEX "Location_path_key" ON "Location"("path");

-- CreateIndex
CREATE INDEX "Location_type_isActive_idx" ON "Location"("type", "isActive");

-- CreateIndex
CREATE INDEX "Location_countryCode_idx" ON "Location"("countryCode");

-- CreateIndex
CREATE UNIQUE INDEX "Location_parentId_slug_key" ON "Location"("parentId", "slug");

-- CreateIndex
CREATE UNIQUE INDEX "Trend_slug_key" ON "Trend"("slug");

-- CreateIndex
CREATE INDEX "Trend_locationId_lastDetectedAt_idx" ON "Trend"("locationId", "lastDetectedAt");

-- CreateIndex
CREATE INDEX "Trend_category_lastDetectedAt_idx" ON "Trend"("category", "lastDetectedAt");

-- CreateIndex
CREATE INDEX "Trend_lastDetectedAt_idx" ON "Trend"("lastDetectedAt");

-- CreateIndex
CREATE INDEX "Trend_sourceProvider_idx" ON "Trend"("sourceProvider");

-- CreateIndex
CREATE UNIQUE INDEX "Trend_sourceProvider_locationId_keyword_key" ON "Trend"("sourceProvider", "locationId", "keyword");

-- CreateIndex
CREATE INDEX "TrendSnapshot_trendId_recordedAt_idx" ON "TrendSnapshot"("trendId", "recordedAt");

-- CreateIndex
CREATE INDEX "TrendSnapshot_recordedAt_idx" ON "TrendSnapshot"("recordedAt");

-- CreateIndex
CREATE UNIQUE INDEX "TrendSnapshot_trendId_recordedAt_key" ON "TrendSnapshot"("trendId", "recordedAt");

-- CreateIndex
CREATE UNIQUE INDEX "Article_canonicalUrl_key" ON "Article"("canonicalUrl");

-- CreateIndex
CREATE INDEX "Article_contentHash_idx" ON "Article"("contentHash");

-- CreateIndex
CREATE INDEX "Article_publisher_idx" ON "Article"("publisher");

-- CreateIndex
CREATE INDEX "Article_publishedAt_idx" ON "Article"("publishedAt");

-- CreateIndex
CREATE INDEX "Article_isHidden_fetchedAt_idx" ON "Article"("isHidden", "fetchedAt");

-- CreateIndex
CREATE INDEX "TrendArticle_articleId_idx" ON "TrendArticle"("articleId");

-- CreateIndex
CREATE UNIQUE INDEX "TopicInsight_trendId_key" ON "TopicInsight"("trendId");

-- CreateIndex
CREATE INDEX "IngestionJob_status_runAfter_idx" ON "IngestionJob"("status", "runAfter");

-- CreateIndex
CREATE INDEX "IngestionJob_createdAt_idx" ON "IngestionJob"("createdAt");

-- CreateIndex
CREATE INDEX "IngestionJob_providerKey_idx" ON "IngestionJob"("providerKey");

-- CreateIndex
CREATE INDEX "SystemStatus_updatedAt_idx" ON "SystemStatus"("updatedAt");

-- AddForeignKey
ALTER TABLE "Location" ADD CONSTRAINT "Location_parentId_fkey" FOREIGN KEY ("parentId") REFERENCES "Location"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Trend" ADD CONSTRAINT "Trend_locationId_fkey" FOREIGN KEY ("locationId") REFERENCES "Location"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Trend" ADD CONSTRAINT "Trend_sourceProvider_fkey" FOREIGN KEY ("sourceProvider") REFERENCES "Provider"("key") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TrendSnapshot" ADD CONSTRAINT "TrendSnapshot_trendId_fkey" FOREIGN KEY ("trendId") REFERENCES "Trend"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TrendArticle" ADD CONSTRAINT "TrendArticle_trendId_fkey" FOREIGN KEY ("trendId") REFERENCES "Trend"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TrendArticle" ADD CONSTRAINT "TrendArticle_articleId_fkey" FOREIGN KEY ("articleId") REFERENCES "Article"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TopicInsight" ADD CONSTRAINT "TopicInsight_trendId_fkey" FOREIGN KEY ("trendId") REFERENCES "Trend"("id") ON DELETE CASCADE ON UPDATE CASCADE;
