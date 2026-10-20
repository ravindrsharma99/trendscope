import { beforeAll, afterAll, describe, expect, it } from "vitest";
import { NextRequest } from "next/server";
import { prisma } from "@/lib/db";
import { GET as getTrends } from "@/app/api/trends/route";
import { GET as getTrend } from "@/app/api/trends/[id]/route";
import { GET as getHistory } from "@/app/api/trends/[id]/history/route";
import { GET as getArticles } from "@/app/api/trends/[id]/articles/route";
import { GET as getCompare } from "@/app/api/trends/compare/route";
import { GET as getLocations } from "@/app/api/locations/route";
import { GET as getCategories } from "@/app/api/categories/route";
import { GET as getAdminStatus } from "@/app/api/admin/status/route";
import { ADMIN_COOKIE, createAdminSessionToken } from "@/lib/auth";

const now = new Date();

async function resetDatabase() {
  await prisma.topicInsight.deleteMany();
  await prisma.trendArticle.deleteMany();
  await prisma.trendSnapshot.deleteMany();
  await prisma.article.deleteMany();
  await prisma.trend.deleteMany();
  await prisma.ingestionJob.deleteMany();
  await prisma.location.deleteMany();
  await prisma.provider.deleteMany();
  await prisma.systemStatus.deleteMany();
}

async function seedApiFixture() {
  await prisma.provider.create({
    data: {
      key: "mock",
      name: "Demo dataset",
      description: "Test provider",
      enabled: true,
      isMock: true,
      periods: ["4h", "24h", "7d", "30d"],
      geographies: ["WORLD", "COUNTRY", "STATE", "CITY"],
      coverage: { worldwide: true, countries: "all" },
      lastSuccessAt: now
    }
  });

  const world = await prisma.location.create({
    data: {
      name: "Worldwide",
      slug: "world",
      path: "world",
      type: "WORLD",
      timezone: "UTC"
    }
  });

  const india = await prisma.location.create({
    data: {
      name: "India",
      slug: "india",
      path: "india",
      type: "COUNTRY",
      parentId: world.id,
      countryCode: "IN",
      timezone: "Asia/Kolkata"
    }
  });

  await prisma.location.create({
    data: {
      name: "Punjab",
      slug: "punjab",
      path: "india/punjab",
      type: "STATE",
      parentId: india.id,
      countryCode: "IN",
      timezone: "Asia/Kolkata"
    }
  });

  const trend = await prisma.trend.create({
    data: {
      keyword: "Metro expansion approval",
      slug: "metro-expansion-approval-world",
      category: "News",
      locationId: world.id,
      sourceProvider: "mock",
      sourceTrendId: "mock-test-1",
      searchInterest: 87.5,
      trendGrowth: 24,
      relatedQueries: ["metro expansion news", "metro expansion route"],
      articleCount: 1,
      firstDetectedAt: new Date(now.getTime() - 2 * 24 * 60 * 60 * 1000),
      lastDetectedAt: now,
      fetchedAt: now
    }
  });

  await prisma.trend.create({
    data: {
      keyword: "Cricket squad announcement",
      slug: "cricket-squad-announcement-world",
      category: "Sports",
      locationId: world.id,
      sourceProvider: "mock",
      sourceTrendId: "mock-test-2",
      searchInterest: 54.2,
      trendGrowth: null,
      relatedQueries: ["cricket squad"],
      articleCount: 0,
      firstDetectedAt: new Date(now.getTime() - 60 * 60 * 1000),
      lastDetectedAt: now,
      fetchedAt: now
    }
  });

  await prisma.trendSnapshot.createMany({
    data: Array.from({ length: 8 }, (_, index) => ({
      trendId: trend.id,
      interestValue: 60 + index * 3.5,
      recordedAt: new Date(now.getTime() - (7 - index) * 3 * 60 * 60 * 1000)
    }))
  });

  const article = await prisma.article.create({
    data: {
      title: "City approves metro expansion",
      canonicalUrl: "https://example.com/test/metro",
      publisher: "Sample Daily",
      summary: "The city approved a sample metro expansion.",
      contentHash: "test-hash",
      isDemo: true,
      fetchedAt: now
    }
  });

  await prisma.trendArticle.create({
    data: { trendId: trend.id, articleId: article.id, relevanceScore: 0.95 }
  });

  await prisma.topicInsight.create({
    data: {
      trendId: trend.id,
      explanation: "A sample explanation.",
      whyTrending: "A sample reason based on the cited source.",
      sourceArticleIds: [article.id],
      isDemo: true
    }
  });

  return { world, india, trend, article };
}

function request(path: string) {
  return new NextRequest(`http://localhost:3010${path}`);
}

beforeAll(async () => {
  await resetDatabase();
  await seedApiFixture();
});

afterAll(async () => {
  await resetDatabase();
  await prisma.$disconnect();
});

describe("GET /api/trends", () => {
  it("returns paginated trends for a location with source metadata", async () => {
    const response = await getTrends(request("/api/trends?location=world&period=24h"));
    expect(response.status).toBe(200);
    const body = (await response.json()) as {
      data: Array<{ keyword: string; rank: number; isDemo: boolean; sparkline: unknown[] }>;
      pagination: { total: number };
      meta: { supportedPeriods: string[]; coverage: { demoMode: boolean } };
    };

    expect(body.data).toHaveLength(2);
    expect(body.data[0].keyword).toBe("Metro expansion approval");
    expect(body.data[0].rank).toBe(1);
    expect(body.data[0].isDemo).toBe(true);
    expect(body.data[0].sparkline.length).toBeGreaterThan(0);
    expect(body.pagination.total).toBe(2);
    expect(body.meta.supportedPeriods).toContain("30d");
    expect(body.meta.coverage.demoMode).toBe(true);
  });

  it("filters by search and category", async () => {
    const searchResponse = await getTrends(
      request("/api/trends?location=world&search=cricket&period=24h")
    );
    const searchBody = (await searchResponse.json()) as { data: { keyword: string }[] };
    expect(searchBody.data).toHaveLength(1);
    expect(searchBody.data[0].keyword).toBe("Cricket squad announcement");

    const categoryResponse = await getTrends(
      request("/api/trends?location=world&category=News&period=24h")
    );
    const categoryBody = (await categoryResponse.json()) as { data: { category: string }[] };
    expect(categoryBody.data).toHaveLength(1);
    expect(categoryBody.data[0].category).toBe("News");
  });

  it("rejects an unknown period with a consistent validation error", async () => {
    const response = await getTrends(request("/api/trends?location=world&period=90d"));
    expect(response.status).toBe(422);
    const body = (await response.json()) as { error: { code: string } };
    expect(body.error.code).toBe("VALIDATION_ERROR");
  });

  it("returns a 404 for an unknown location", async () => {
    const response = await getTrends(request("/api/trends?location=india/punjab/jalandhar"));
    expect(response.status).toBe(404);
    const body = (await response.json()) as { error: { code: string } };
    expect(body.error.code).toBe("LOCATION_NOT_FOUND");
  });
});

describe("trend detail API", () => {
  it("returns detail including insight and cited sources", async () => {
    const response = await getTrend(
      request("/api/trends/metro-expansion-approval-world"),
      { params: Promise.resolve({ id: "metro-expansion-approval-world" }) }
    );
    expect(response.status).toBe(200);
    const body = (await response.json()) as {
      data: { keyword: string; insight: { sources: unknown[] } | null; articles: unknown[] };
    };
    expect(body.data.keyword).toBe("Metro expansion approval");
    expect(body.data.insight?.sources).toHaveLength(1);
    expect(body.data.articles).toHaveLength(1);
  });

  it("returns timeline history and articles", async () => {
    const historyResponse = await getHistory(
      request("/api/trends/metro-expansion-approval-world/history?period=7d"),
      { params: Promise.resolve({ id: "metro-expansion-approval-world" }) }
    );
    const historyBody = (await historyResponse.json()) as {
      data: { interestValue: number }[];
    };
    expect(historyBody.data.length).toBe(8);

    const articlesResponse = await getArticles(
      request("/api/trends/metro-expansion-approval-world/articles"),
      { params: Promise.resolve({ id: "metro-expansion-approval-world" }) }
    );
    const articlesBody = (await articlesResponse.json()) as { data: unknown[] };
    expect(articlesBody.data).toHaveLength(1);
  });
});

describe("trend comparison API", () => {
  it("returns aligned source-backed series and momentum labels", async () => {
    const metro = await prisma.trend.findUnique({
      where: { slug: "metro-expansion-approval-world" }
    });
    const cricket = await prisma.trend.findUnique({
      where: { slug: "cricket-squad-announcement-world" }
    });
    expect(metro).not.toBeNull();
    expect(cricket).not.toBeNull();

    const response = await getCompare(
      request(
        `/api/trends/compare?ids=${metro!.id},${cricket!.id}&period=7d`
      )
    );
    expect(response.status).toBe(200);
    const body = (await response.json()) as {
      data: {
        series: Array<{
          keyword: string;
          points: unknown[];
          momentum: { key: string };
        }>;
      };
    };
    expect(body.data.series).toHaveLength(2);
    expect(body.data.series[0].keyword).toBe("Metro expansion approval");
    expect(body.data.series[0].points).toHaveLength(8);
    expect(body.data.series[0].momentum.key).toBe("rising");
    expect(body.data.series[1].keyword).toBe("Cricket squad announcement");
    expect(body.data.series[1].points).toHaveLength(0);
    expect(body.data.series[1].momentum.key).toBe("new");
  });

  it("rejects comparisons with fewer than two signals", async () => {
    const response = await getCompare(
      request("/api/trends/compare?ids=one&period=7d")
    );
    expect(response.status).toBe(422);
    const body = (await response.json()) as { error: { code: string } };
    expect(body.error.code).toBe("COMPARISON_TOO_SMALL");
  });
});

describe("locations and categories APIs", () => {
  it("returns hierarchical children and coverage metadata", async () => {
    const response = await getLocations(request("/api/locations?type=COUNTRY"));
    expect(response.status).toBe(200);
    const body = (await response.json()) as {
      data: { name: string }[];
      meta: { demoMode: boolean; supportedLevels: string[] };
    };
    expect(body.data.map((item) => item.name)).toContain("India");
    expect(body.meta.demoMode).toBe(true);
    expect(body.meta.supportedLevels).toContain("CITY");
  });

  it("returns category counts for the active window", async () => {
    const response = await getCategories(
      request("/api/categories?location=world&period=24h")
    );
    expect(response.status).toBe(200);
    const body = (await response.json()) as { data: { name: string; count: number }[] };
    expect(body.data.find((item) => item.name === "News")?.count).toBe(1);
    expect(body.data.find((item) => item.name === "Sports")?.count).toBe(1);
  });
});

describe("admin status API", () => {
  it("rejects requests without an admin session", async () => {
    const response = await getAdminStatus(request("/api/admin/status"));
    expect(response.status).toBe(401);
  });

  it("returns the admin snapshot under a data envelope", async () => {
    const response = await getAdminStatus(
      new NextRequest("http://localhost:3010/api/admin/status", {
        headers: {
          cookie: `${ADMIN_COOKIE}=${createAdminSessionToken()}`
        }
      })
    );
    expect(response.status).toBe(200);
    const body = (await response.json()) as {
      data: { stats: { trendCount: number }; providers: unknown[] };
    };
    expect(body.data.stats.trendCount).toBe(2);
    expect(body.data.providers.length).toBeGreaterThan(0);
  });
});
