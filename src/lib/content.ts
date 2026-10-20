import { prisma } from "@/lib/db";
import { contentHash } from "@/lib/slug";
import { invalidateCache } from "@/lib/cache";

type DiscoveredArticle = {
  title: string;
  url: string;
  canonical_url?: string;
  publisher: string;
  author?: string | null;
  published_at?: string | null;
  summary?: string | null;
  text?: string | null;
  content_hash?: string | null;
  language?: string | null;
};

type DiscoverResponse = {
  articles: DiscoveredArticle[];
  warnings?: string[];
};

export function contentServiceEnabled(): boolean {
  return (
    process.env.CONTENT_SERVICE_ENABLED === "true" &&
    Boolean(process.env.CONTENT_SERVICE_URL)
  );
}

export async function discoverArticles(
  topic: string,
  geo?: string | null,
  limit = 5,
  extract = false
): Promise<DiscoverResponse> {
  if (!contentServiceEnabled()) {
    throw new Error("Content extraction service is disabled.");
  }
  const base = (process.env.CONTENT_SERVICE_URL ?? "").replace(/\/$/, "");
  const response = await fetch(`${base}/discover`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ topic, geo: geo ?? "US", limit, extract }),
    signal: AbortSignal.timeout(60_000)
  });
  if (!response.ok) {
    throw new Error(`Content service returned ${response.status}: ${await response.text()}`);
  }
  return (await response.json()) as DiscoverResponse;
}

export async function refreshArticlesForTrends(limit = 10): Promise<{
  processed: number;
  articlesCreated: number;
  skipped: boolean;
  warnings: string[];
}> {
  if (!contentServiceEnabled()) {
    return { processed: 0, articlesCreated: 0, skipped: true, warnings: [] };
  }

  const trends = await prisma.trend.findMany({
    where: {
      sourceProvider: { not: "mock" },
      articleCount: { lt: 3 },
      lastDetectedAt: { gte: new Date(Date.now() - 24 * 60 * 60 * 1000) }
    },
    orderBy: { lastDetectedAt: "desc" },
    take: limit,
    include: { location: { select: { countryCode: true } } }
  });

  const warnings: string[] = [];
  let articlesCreated = 0;

  for (const trend of trends) {
    try {
      const discovered = await discoverArticles(
        trend.keyword,
        trend.location.countryCode,
        5,
        process.env.STORE_FULL_ARTICLE_TEXT === "true"
      );
      warnings.push(...(discovered.warnings ?? []));

      let relevance = 1;
      for (const article of discovered.articles) {
        const canonicalUrl = article.canonical_url || article.url;
        if (!canonicalUrl) continue;
        const canStore = process.env.STORE_FULL_ARTICLE_TEXT === "true";
        const saved = await prisma.article.upsert({
          where: { canonicalUrl },
          create: {
            title: article.title,
            canonicalUrl,
            publisher: article.publisher || "Unknown publisher",
            author: article.author ?? null,
            publishedAt: article.published_at ? new Date(article.published_at) : null,
            summary: article.summary ?? null,
            extractedText: canStore ? article.text ?? null : null,
            extractedTextRetained: canStore && Boolean(article.text),
            contentHash:
              article.content_hash ||
              contentHash(`${canonicalUrl}\n${article.title}\n${article.publisher}`),
            fetchedAt: new Date(),
            language: article.language ?? null,
            sourceProvider: "content-service",
            isDemo: false
          },
          update: {
            title: article.title,
            publisher: article.publisher || "Unknown publisher",
            author: article.author ?? null,
            publishedAt: article.published_at ? new Date(article.published_at) : null,
            summary: article.summary ?? null,
            fetchedAt: new Date(),
            ...(canStore
              ? {
                  extractedText: article.text ?? null,
                  extractedTextRetained: Boolean(article.text)
                }
              : {})
          }
        });

        await prisma.trendArticle.upsert({
          where: { trendId_articleId: { trendId: trend.id, articleId: saved.id } },
          create: {
            trendId: trend.id,
            articleId: saved.id,
            relevanceScore: Math.max(0.1, relevance)
          },
          update: { relevanceScore: Math.max(0.1, relevance) }
        });
        relevance -= 0.1;
        articlesCreated += 1;
      }

      const count = await prisma.trendArticle.count({
        where: { trendId: trend.id, article: { isHidden: false } }
      });
      await prisma.trend.update({ where: { id: trend.id }, data: { articleCount: count } });
    } catch (error) {
      warnings.push(`${trend.keyword}: ${(error as Error).message}`);
      console.error("[articles] discovery failed", trend.id, error);
    }
  }

  invalidateCache("trends:");
  invalidateCache("trend:");
  return { processed: trends.length, articlesCreated, skipped: false, warnings };
}
