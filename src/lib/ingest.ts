import type { Location, Provider, Trend } from "@prisma/client";
import { prisma } from "@/lib/db";
import { contentHash, stableHash, trendSlug } from "@/lib/slug";
import { invalidateCache } from "@/lib/cache";
import { getProviderAdapter } from "@/lib/providers/registry";
import type { ProviderArticle, ProviderTrend, ProviderLocation } from "@/lib/providers/types";

export type IngestionStats = {
  providersRun: number;
  trendsUpserted: number;
  snapshotsCreated: number;
  articlesUpserted: number;
  errors: string[];
  startedAt: string;
  finishedAt: string;
};

function toProviderLocation(location: Location): ProviderLocation {
  return {
    id: location.id,
    name: location.name,
    slug: location.slug,
    path: location.path,
    type: location.type,
    countryCode: location.countryCode
  };
}

async function ensureUniqueTrendSlug(
  keyword: string,
  locationPath: string,
  providerKey: string
): Promise<string> {
  const base = trendSlug(keyword, locationPath);
  const existing = await prisma.trend.findUnique({ where: { slug: base } });
  if (!existing) return base;
  return `${base}-${providerKey.replace(/[^a-z0-9-]/g, "-")}-${stableHash(
    `${providerKey}:${locationPath}:${keyword}`
  ).slice(0, 6)}`;
}

async function upsertArticle(article: ProviderArticle, providerKey: string, isDemo: boolean) {
  const hash = contentHash(
    `${article.canonicalUrl}\n${article.title}\n${article.publisher}`
  );
  return prisma.article.upsert({
    where: { canonicalUrl: article.canonicalUrl },
    create: {
      title: article.title,
      canonicalUrl: article.canonicalUrl,
      publisher: article.publisher,
      author: article.author ?? null,
      publishedAt: article.publishedAt ?? null,
      summary: article.summary ?? null,
      contentHash: hash,
      fetchedAt: new Date(),
      language: article.language ?? "en",
      sourceProvider: providerKey,
      isDemo,
      // Full text is never persisted by the trend ingestion path. The
      // extraction service only returns it when explicitly permitted.
      extractedText: null,
      extractedTextRetained: false
    },
    update: {
      title: article.title,
      publisher: article.publisher,
      author: article.author ?? null,
      publishedAt: article.publishedAt ?? null,
      summary: article.summary ?? null,
      contentHash: hash,
      fetchedAt: new Date(),
      sourceProvider: providerKey
    }
  });
}

async function persistTrend(
  trend: ProviderTrend,
  providerKey: string,
  isDemo: boolean,
  location: Location
): Promise<{ createdSnapshots: number; articles: number; trend: Trend }> {
  const existing = await prisma.trend.findUnique({
    where: {
      sourceProvider_locationId_keyword: {
        sourceProvider: providerKey,
        locationId: location.id,
        keyword: trend.keyword
      }
    }
  });

  const slug =
    existing?.slug ??
    (await ensureUniqueTrendSlug(trend.keyword, location.path, providerKey));

  const saved = await prisma.trend.upsert({
    where: {
      sourceProvider_locationId_keyword: {
        sourceProvider: providerKey,
        locationId: location.id,
        keyword: trend.keyword
      }
    },
    create: {
      keyword: trend.keyword,
      slug,
      category: trend.category,
      locationId: location.id,
      sourceProvider: providerKey,
      sourceTrendId: trend.sourceTrendId,
      sourceUrl: trend.sourceUrl ?? null,
      sourceMetricLabel: trend.sourceMetricLabel ?? null,
      searchInterest: trend.searchInterest,
      trendGrowth: trend.trendGrowth,
      relatedQueries: trend.relatedQueries,
      firstDetectedAt: trend.firstDetectedAt,
      lastDetectedAt: trend.lastDetectedAt,
      fetchedAt: new Date()
    },
    update: {
      category: trend.category,
      sourceTrendId: trend.sourceTrendId,
      sourceUrl: trend.sourceUrl ?? null,
      sourceMetricLabel: trend.sourceMetricLabel ?? null,
      searchInterest: trend.searchInterest,
      trendGrowth: trend.trendGrowth,
      relatedQueries: trend.relatedQueries,
      lastDetectedAt: trend.lastDetectedAt,
      fetchedAt: new Date()
    }
  });

  let createdSnapshots = 0;
  if (trend.timeline.length > 0) {
    const result = await prisma.trendSnapshot.createMany({
      data: trend.timeline.map((point) => ({
        trendId: saved.id,
        interestValue: point.interestValue,
        recordedAt: point.recordedAt
      })),
      skipDuplicates: true
    });
    createdSnapshots = result.count;
  }

  let articles = 0;
  if (trend.articles?.length) {
    let relevance = 1;
    for (const article of trend.articles) {
      const savedArticle = await upsertArticle(article, providerKey, isDemo);
      await prisma.trendArticle.upsert({
        where: { trendId_articleId: { trendId: saved.id, articleId: savedArticle.id } },
        create: {
          trendId: saved.id,
          articleId: savedArticle.id,
          relevanceScore: Math.max(0.1, relevance)
        },
        update: { relevanceScore: Math.max(0.1, relevance) }
      });
      relevance -= 0.08;
      articles += 1;
    }
  }

  const articleCount = await prisma.trendArticle.count({
    where: { trendId: saved.id, article: { isHidden: false } }
  });
  const updated = await prisma.trend.update({
    where: { id: saved.id },
    data: { articleCount }
  });

  return { createdSnapshots, articles, trend: updated };
}

export async function runIngestion(options?: {
  providerKeys?: string[];
  now?: Date;
}): Promise<IngestionStats> {
  const now = options?.now ?? new Date();
  const startedAt = new Date().toISOString();
  const errors: string[] = [];

  const providers: Provider[] = options?.providerKeys?.length
    ? await prisma.provider.findMany({ where: { key: { in: options.providerKeys } } })
    : await prisma.provider.findMany({ where: { enabled: true } });

  const activeLocations = await prisma.location.findMany({
    where: { isActive: true },
    orderBy: { path: "asc" }
  });
  const byPath = new Map(activeLocations.map((location) => [location.path, location]));

  let trendsUpserted = 0;
  let snapshotsCreated = 0;
  let articlesUpserted = 0;
  let providersRun = 0;

  for (const provider of providers) {
    const adapter = getProviderAdapter(provider.key);
    if (!adapter) {
      const message = `No adapter registered for provider "${provider.key}".`;
      errors.push(message);
      await prisma.provider.update({
        where: { key: provider.key },
        data: { lastError: message, lastRunAt: now }
      });
      continue;
    }

    try {
      const providerLocations = activeLocations
        .map(toProviderLocation)
        .filter((location) => adapter.capabilities.geographies.includes(location.type));
      const fetched = await adapter.fetchTrends({
        locations: providerLocations,
        now
      });

      for (const trend of fetched) {
        const location = byPath.get(trend.locationPath);
        if (!location) {
          errors.push(
            `Skipped "${trend.keyword}": unknown location path "${trend.locationPath}".`
          );
          continue;
        }
        const result = await persistTrend(trend, provider.key, adapter.isMock, location);
        trendsUpserted += 1;
        snapshotsCreated += result.createdSnapshots;
        articlesUpserted += result.articles;
      }

      providersRun += 1;
      await prisma.provider.update({
        where: { key: provider.key },
        data: {
          lastRunAt: now,
          lastSuccessAt: new Date(),
          lastError: null,
          name: adapter.name,
          description: adapter.description,
          periods: [...adapter.capabilities.periods],
          geographies: [...adapter.capabilities.geographies],
          isMock: adapter.isMock,
          homepageUrl: adapter.homepageUrl ?? null
        }
      });
    } catch (error) {
      const message = `${provider.key}: ${(error as Error).message}`;
      errors.push(message);
      console.error("[ingest] provider failed", provider.key, error);
      await prisma.provider.update({
        where: { key: provider.key },
        data: { lastRunAt: now, lastError: message }
      });
    }
  }

  if (providersRun === 0 && errors.length > 0) {
    throw new Error(errors.join("; "));
  }

  invalidateCache("trends:");
  invalidateCache("categories:");
  invalidateCache("dashboard:");

  const stats: IngestionStats = {
    providersRun,
    trendsUpserted,
    snapshotsCreated,
    articlesUpserted,
    errors,
    startedAt,
    finishedAt: new Date().toISOString()
  };
  console.info("[ingest] completed", stats);
  return stats;
}
