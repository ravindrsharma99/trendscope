import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/db";
import { cached, cacheTtl } from "@/lib/cache";
import {
  periodCutoff,
  TREND_PERIODS,
  type TrendPeriod
} from "@/lib/periods";
import {
  getActiveProviderState,
  getLocationBreadcrumb,
  resolveLocation,
  serializeLocation,
  type CoverageInfo,
  type SerializedLocation
} from "@/lib/locations";
import { getMomentum, type MomentumSignal } from "@/lib/momentum";

export type SparkPoint = { t: string; v: number };

export type TrendListItem = {
  id: string;
  keyword: string;
  slug: string;
  category: string;
  rank: number;
  location: SerializedLocation;
  sourceProvider: string;
  sourceProviderName: string;
  sourceUrl: string | null;
  sourceMetricLabel: string | null;
  isDemo: boolean;
  searchInterest: number | null;
  trendGrowth: number | null;
  momentum: MomentumSignal;
  relatedQueries: string[];
  articleCount: number;
  firstDetectedAt: string;
  lastDetectedAt: string;
  fetchedAt: string;
  sparkline: SparkPoint[];
};

export type TrendQueryOptions = {
  locationPath?: string | null;
  period?: TrendPeriod;
  category?: string | null;
  search?: string | null;
  page?: number;
  limit?: number;
};

export type TrendQueryResult = {
  data: TrendListItem[];
  location: SerializedLocation;
  breadcrumb: SerializedLocation[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
    hasNext: boolean;
    hasPrev: boolean;
  };
  meta: {
    period: TrendPeriod;
    supportedPeriods: TrendPeriod[];
    categories: { name: string; count: number }[];
    coverage: CoverageInfo;
    generatedAt: string;
  };
};

function downsample<T>(items: T[], max: number): T[] {
  if (items.length <= max) return items;
  const step = (items.length - 1) / (max - 1);
  return Array.from({ length: max }, (_, index) => items[Math.round(index * step)]);
}

export async function getTrends(options: TrendQueryOptions): Promise<TrendQueryResult | null> {
  const location = await resolveLocation(options.locationPath);
  if (!location) return null;

  const period = options.period ?? "24h";
  const page = Math.max(1, options.page ?? 1);
  const limit = Math.min(100, Math.max(1, options.limit ?? 20));
  const key = `trends:${location.id}:${period}:${options.category ?? ""}:${options.search ?? ""}:${page}:${limit}`;

  return cached(key, cacheTtl(), async () => {
    const coverage = await getActiveProviderState();
    const cutoff = periodCutoff(period);
    const where: Prisma.TrendWhereInput = {
      locationId: location.id,
      lastDetectedAt: { gte: cutoff },
      ...(options.category ? { category: options.category } : {}),
      ...(options.search
        ? {
            OR: [
              { keyword: { contains: options.search, mode: "insensitive" } },
              { relatedQueries: { has: options.search } }
            ]
          }
        : {})
    };

    const [trends, total, categoriesRaw] = await Promise.all([
      prisma.trend.findMany({
        where,
        include: { provider: true },
        orderBy: [{ searchInterest: { sort: "desc", nulls: "last" } }, { lastDetectedAt: "desc" }],
        skip: (page - 1) * limit,
        take: limit
      }),
      prisma.trend.count({ where }),
      prisma.trend.groupBy({
        by: ["category"],
        where: {
          locationId: location.id,
          lastDetectedAt: { gte: cutoff }
        },
        _count: { category: true },
        orderBy: { _count: { category: "desc" } }
      })
    ]);

    const trendIds = trends.map((trend) => trend.id);
    const snapshots = trendIds.length
      ? await prisma.trendSnapshot.findMany({
          where: {
            trendId: { in: trendIds },
            recordedAt: { gte: new Date(Date.now() - 24 * 60 * 60 * 1000) }
          },
          orderBy: { recordedAt: "asc" },
          select: { trendId: true, interestValue: true, recordedAt: true }
        })
      : [];

    const snapshotsByTrend = new Map<string, SparkPoint[]>();
    for (const snapshot of snapshots) {
      const list = snapshotsByTrend.get(snapshot.trendId) ?? [];
      list.push({ t: snapshot.recordedAt.toISOString(), v: snapshot.interestValue });
      snapshotsByTrend.set(snapshot.trendId, list);
    }

    const breadcrumb = await getLocationBreadcrumb(location);
    const data: TrendListItem[] = trends.map((trend, index) => ({
      id: trend.id,
      keyword: trend.keyword,
      slug: trend.slug,
      category: trend.category,
      rank: (page - 1) * limit + index + 1,
      location: serializeLocation(location),
      sourceProvider: trend.sourceProvider,
      sourceProviderName: trend.provider.name,
      sourceUrl: trend.sourceUrl,
      sourceMetricLabel: trend.sourceMetricLabel,
      isDemo: trend.provider.isMock,
      searchInterest: trend.searchInterest,
      trendGrowth: trend.trendGrowth,
      momentum: getMomentum({
        trendGrowth: trend.trendGrowth,
        firstDetectedAt: trend.firstDetectedAt,
        lastDetectedAt: trend.lastDetectedAt
      }),
      relatedQueries: trend.relatedQueries,
      articleCount: trend.articleCount,
      firstDetectedAt: trend.firstDetectedAt.toISOString(),
      lastDetectedAt: trend.lastDetectedAt.toISOString(),
      fetchedAt: trend.fetchedAt.toISOString(),
      sparkline: downsample(snapshotsByTrend.get(trend.id) ?? [], 18)
    }));

    return {
      data,
      location: serializeLocation(location),
      breadcrumb,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / limit)),
        hasNext: page * limit < total,
        hasPrev: page > 1
      },
      meta: {
        period,
        supportedPeriods: coverage.periods,
        categories: categoriesRaw.map((item) => ({
          name: item.category,
          count: item._count.category
        })),
        coverage,
        generatedAt: new Date().toISOString()
      }
    };
  });
}

export async function getDashboardSummary(locationId: string, period: TrendPeriod) {
  const cutoff = periodCutoff(period);
  const where: Prisma.TrendWhereInput = {
    locationId,
    lastDetectedAt: { gte: cutoff }
  };

  const [totalTrends, articleAggregate, latest, sourceGroups, demoCount] = await Promise.all([
    prisma.trend.count({ where }),
    prisma.trend.aggregate({ where, _sum: { articleCount: true } }),
    prisma.trend.aggregate({ where, _max: { lastDetectedAt: true, fetchedAt: true } }),
    prisma.trend.groupBy({
      by: ["sourceProvider"],
      where,
      _count: { sourceProvider: true }
    }),
    prisma.trend.count({ where: { ...where, sourceProvider: "mock" } })
  ]);

  return {
    totalTrends,
    totalArticles: articleAggregate._sum.articleCount ?? 0,
    lastDetectedAt: latest._max.lastDetectedAt?.toISOString() ?? null,
    lastFetchedAt: latest._max.fetchedAt?.toISOString() ?? null,
    sources: sourceGroups.map((group) => ({
      key: group.sourceProvider,
      count: group._count.sourceProvider
    })),
    demoCount
  };
}

export type RegionalPulseItem = {
  id: string;
  name: string;
  path: string;
  type: string;
  count: number;
  avgInterest: number | null;
};

/**
 * Activity inside the immediate child locations of the current page.
 * Only children with at least one detected trend in the window are returned.
 */
export async function getRegionalPulse(
  locationId: string,
  period: TrendPeriod
): Promise<RegionalPulseItem[]> {
  return cached(`regional:${locationId}:${period}`, cacheTtl(), async () => {
    const parent = await prisma.location.findUnique({
      where: { id: locationId },
      select: { type: true }
    });
    if (!parent) return [];

    // Countries are top-level roots in the seeded hierarchy rather than children of
    // the synthetic "world" row, so world coverage is assembled from them explicitly.
    const children = await prisma.location.findMany({
      where:
        parent.type === "WORLD"
          ? {
              isActive: true,
              OR: [
                { parentId: locationId },
                { parentId: null, type: "COUNTRY" }
              ]
            }
          : { parentId: locationId, isActive: true },
      select: { id: true, name: true, path: true, type: true }
    });
    if (children.length === 0) return [];

    const cutoff = periodCutoff(period);
    const groups = await prisma.trend.groupBy({
      by: ["locationId"],
      where: {
        locationId: { in: children.map((child) => child.id) },
        lastDetectedAt: { gte: cutoff }
      },
      _count: { locationId: true },
      _avg: { searchInterest: true }
    });
    const byLocation = new Map(groups.map((group) => [group.locationId, group]));

    return children
      .map((child) => {
        const group = byLocation.get(child.id);
        return {
          ...child,
          count: group?._count.locationId ?? 0,
          avgInterest: group?._avg.searchInterest ?? null
        };
      })
      .filter((item) => item.count > 0)
      .sort(
        (a, b) =>
          b.count - a.count || (b.avgInterest ?? 0) - (a.avgInterest ?? 0)
      )
      .slice(0, 6);
  });
}

export type ArticleView = {
  id: string;
  title: string;
  canonicalUrl: string;
  publisher: string;
  author: string | null;
  publishedAt: string | null;
  summary: string | null;
  fetchedAt: string;
  sourceProvider: string | null;
  isDemo: boolean;
  relevanceScore: number;
  isHidden: boolean;
};

export type InsightView = {
  id: string;
  explanation: string;
  whyTrending: string;
  developments: string[];
  relatedKeywords: string[];
  generatedAt: string;
  provider: string;
  model: string | null;
  isAiGenerated: boolean;
  isDemo: boolean;
  sources: ArticleView[];
};

export type TrendDetail = TrendListItem & {
  insight: InsightView | null;
  articles: ArticleView[];
  sources: { key: string; name: string; isMock: boolean }[];
  relatedTrends: Pick<TrendListItem, "id" | "keyword" | "slug" | "category" | "searchInterest" | "trendGrowth" | "momentum" | "articleCount" | "isDemo">[];
};

export async function getTrendDetail(slugOrId: string): Promise<TrendDetail | null> {
  return cached(`trend:${slugOrId}`, cacheTtl(), async () => {
    const trend = await prisma.trend.findFirst({
      where: { OR: [{ slug: slugOrId }, { id: slugOrId }] },
      include: {
        provider: true,
        location: true,
        insight: true,
        articles: {
          where: { article: { isHidden: false } },
          orderBy: { relevanceScore: "desc" },
          include: { article: true }
        }
      }
    });
    if (!trend) return null;

    const [snapshots, related, breadcrumb] = await Promise.all([
      prisma.trendSnapshot.findMany({
        where: { trendId: trend.id },
        orderBy: { recordedAt: "asc" },
        select: { interestValue: true, recordedAt: true }
      }),
      prisma.trend.findMany({
        where: {
          locationId: trend.locationId,
          category: trend.category,
          id: { not: trend.id }
        },
        include: { provider: true },
        orderBy: [{ searchInterest: { sort: "desc", nulls: "last" } }, { lastDetectedAt: "desc" }],
        take: 4
      }),
      getLocationBreadcrumb(trend.location)
    ]);

    const articles: ArticleView[] = trend.articles.map(({ article, relevanceScore }) => ({
      id: article.id,
      title: article.title,
      canonicalUrl: article.canonicalUrl,
      publisher: article.publisher,
      author: article.author,
      publishedAt: article.publishedAt?.toISOString() ?? null,
      summary: article.summary,
      fetchedAt: article.fetchedAt.toISOString(),
      sourceProvider: article.sourceProvider,
      isDemo: article.isDemo,
      relevanceScore,
      isHidden: article.isHidden
    }));

    const sourceArticles = articles.filter((article) =>
      trend.insight?.sourceArticleIds.includes(article.id)
    );

    const insight: InsightView | null = trend.insight
      ? {
          id: trend.insight.id,
          explanation: trend.insight.explanation,
          whyTrending: trend.insight.whyTrending,
          developments: trend.insight.developments,
          relatedKeywords: trend.insight.relatedKeywords,
          generatedAt: trend.insight.generatedAt.toISOString(),
          provider: trend.insight.provider,
          model: trend.insight.model,
          isAiGenerated: trend.insight.isAiGenerated,
          isDemo: trend.insight.isDemo,
          sources: sourceArticles
        }
      : null;

    return {
      id: trend.id,
      keyword: trend.keyword,
      slug: trend.slug,
      category: trend.category,
      rank: 1,
      location: serializeLocation(trend.location),
      sourceProvider: trend.sourceProvider,
      sourceProviderName: trend.provider.name,
      sourceUrl: trend.sourceUrl,
      sourceMetricLabel: trend.sourceMetricLabel,
      isDemo: trend.provider.isMock,
      searchInterest: trend.searchInterest,
      trendGrowth: trend.trendGrowth,
      momentum: getMomentum({
        trendGrowth: trend.trendGrowth,
        firstDetectedAt: trend.firstDetectedAt,
        lastDetectedAt: trend.lastDetectedAt
      }),
      relatedQueries: trend.relatedQueries,
      articleCount: trend.articleCount,
      firstDetectedAt: trend.firstDetectedAt.toISOString(),
      lastDetectedAt: trend.lastDetectedAt.toISOString(),
      fetchedAt: trend.fetchedAt.toISOString(),
      sparkline: downsample(
        snapshots.map((snapshot) => ({
          t: snapshot.recordedAt.toISOString(),
          v: snapshot.interestValue
        })),
        18
      ),
      insight,
      articles,
      sources: [{ key: trend.provider.key, name: trend.provider.name, isMock: trend.provider.isMock }],
      relatedTrends: related.map((item) => ({
        id: item.id,
        keyword: item.keyword,
        slug: item.slug,
        category: item.category,
        searchInterest: item.searchInterest,
        trendGrowth: item.trendGrowth,
        momentum: getMomentum({
          trendGrowth: item.trendGrowth,
          firstDetectedAt: item.firstDetectedAt,
          lastDetectedAt: item.lastDetectedAt
        }),
        articleCount: item.articleCount,
        isDemo: item.provider.isMock
      }))
    };
  });
}

export async function getTrendHistory(slugOrId: string, period: TrendPeriod) {
  const trend = await prisma.trend.findFirst({
    where: { OR: [{ slug: slugOrId }, { id: slugOrId }] },
    select: { id: true, keyword: true, locationId: true }
  });
  if (!trend) return null;
  const cutoff = periodCutoff(period);
  const snapshots = await prisma.trendSnapshot.findMany({
    where: { trendId: trend.id, recordedAt: { gte: cutoff } },
    orderBy: { recordedAt: "asc" },
    select: { interestValue: true, recordedAt: true }
  });

  return {
    trendId: trend.id,
    keyword: trend.keyword,
    period,
    data: snapshots.map((snapshot) => ({
      recordedAt: snapshot.recordedAt.toISOString(),
      interestValue: snapshot.interestValue
    }))
  };
}

export async function getTrendArticles(slugOrId: string) {
  const trend = await prisma.trend.findFirst({
    where: { OR: [{ slug: slugOrId }, { id: slugOrId }] },
    select: { id: true }
  });
  if (!trend) return null;
  const links = await prisma.trendArticle.findMany({
    where: { trendId: trend.id, article: { isHidden: false } },
    orderBy: { relevanceScore: "desc" },
    include: { article: true }
  });
  return links.map(({ article, relevanceScore }) => ({
    id: article.id,
    title: article.title,
    canonicalUrl: article.canonicalUrl,
    publisher: article.publisher,
    author: article.author,
    publishedAt: article.publishedAt?.toISOString() ?? null,
    summary: article.summary,
    fetchedAt: article.fetchedAt.toISOString(),
    sourceProvider: article.sourceProvider,
    isDemo: article.isDemo,
    relevanceScore
  }));
}

export async function getCategoriesForLocation(
  locationPath: string,
  period: TrendPeriod
): Promise<{ data: { name: string; count: number }[]; period: TrendPeriod } | null> {
  const location = await resolveLocation(locationPath);
  if (!location) return null;
  const key = `categories:${location.id}:${period}`;
  return cached(key, cacheTtl() * 4, async () => {
    const cutoff = periodCutoff(period);
    const categories = await prisma.trend.groupBy({
      by: ["category"],
      where: { locationId: location.id, lastDetectedAt: { gte: cutoff } },
      _count: { category: true },
      orderBy: { _count: { category: "desc" } }
    });
    return {
      data: categories.map((category) => ({
        name: category.category,
        count: category._count.category
      })),
      period
    };
  });
}

export function normalizePeriod(
  requested: string | null | undefined,
  supported: TrendPeriod[]
): TrendPeriod {
  if (requested && (TREND_PERIODS as readonly string[]).includes(requested)) {
    if (supported.includes(requested as TrendPeriod)) return requested as TrendPeriod;
  }
  return supported.includes("24h") ? "24h" : supported[0] ?? "24h";
}
