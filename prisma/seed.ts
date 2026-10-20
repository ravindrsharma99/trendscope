import "dotenv/config";
import { PrismaClient, type LocationType } from "@prisma/client";
import { runIngestion } from "../src/lib/ingest";
import { listProviderAdapters } from "../src/lib/providers/registry";

const prisma = new PrismaClient();

type LocationSeed = {
  name: string;
  slug: string;
  path: string;
  type: LocationType;
  countryCode: string | null;
  timezone: string;
};

const LOCATIONS: LocationSeed[] = [
  { name: "Worldwide", slug: "world", path: "world", type: "WORLD", countryCode: null, timezone: "UTC" },

  { name: "India", slug: "india", path: "india", type: "COUNTRY", countryCode: "IN", timezone: "Asia/Kolkata" },
  { name: "Punjab", slug: "punjab", path: "india/punjab", type: "STATE", countryCode: "IN", timezone: "Asia/Kolkata" },
  { name: "Jalandhar", slug: "jalandhar", path: "india/punjab/jalandhar", type: "CITY", countryCode: "IN", timezone: "Asia/Kolkata" },
  { name: "Amritsar", slug: "amritsar", path: "india/punjab/amritsar", type: "CITY", countryCode: "IN", timezone: "Asia/Kolkata" },
  { name: "Ludhiana", slug: "ludhiana", path: "india/punjab/ludhiana", type: "CITY", countryCode: "IN", timezone: "Asia/Kolkata" },
  { name: "Himachal Pradesh", slug: "himachal-pradesh", path: "india/himachal-pradesh", type: "STATE", countryCode: "IN", timezone: "Asia/Kolkata" },
  { name: "Shimla", slug: "shimla", path: "india/himachal-pradesh/shimla", type: "CITY", countryCode: "IN", timezone: "Asia/Kolkata" },
  { name: "Dharamshala", slug: "dharamshala", path: "india/himachal-pradesh/dharamshala", type: "CITY", countryCode: "IN", timezone: "Asia/Kolkata" },
  { name: "Maharashtra", slug: "maharashtra", path: "india/maharashtra", type: "STATE", countryCode: "IN", timezone: "Asia/Kolkata" },
  { name: "Mumbai", slug: "mumbai", path: "india/maharashtra/mumbai", type: "CITY", countryCode: "IN", timezone: "Asia/Kolkata" },
  { name: "Delhi", slug: "delhi", path: "india/delhi", type: "STATE", countryCode: "IN", timezone: "Asia/Kolkata" },
  { name: "Karnataka", slug: "karnataka", path: "india/karnataka", type: "STATE", countryCode: "IN", timezone: "Asia/Kolkata" },
  { name: "Bengaluru", slug: "bengaluru", path: "india/karnataka/bengaluru", type: "CITY", countryCode: "IN", timezone: "Asia/Kolkata" },

  { name: "United States", slug: "united-states", path: "united-states", type: "COUNTRY", countryCode: "US", timezone: "America/New_York" },
  { name: "California", slug: "california", path: "united-states/california", type: "STATE", countryCode: "US", timezone: "America/Los_Angeles" },
  { name: "Los Angeles", slug: "los-angeles", path: "united-states/california/los-angeles", type: "CITY", countryCode: "US", timezone: "America/Los_Angeles" },
  { name: "San Francisco", slug: "san-francisco", path: "united-states/california/san-francisco", type: "CITY", countryCode: "US", timezone: "America/Los_Angeles" },
  { name: "New York", slug: "new-york", path: "united-states/new-york", type: "STATE", countryCode: "US", timezone: "America/New_York" },
  { name: "New York City", slug: "new-york-city", path: "united-states/new-york/new-york-city", type: "CITY", countryCode: "US", timezone: "America/New_York" },

  { name: "United Kingdom", slug: "united-kingdom", path: "united-kingdom", type: "COUNTRY", countryCode: "GB", timezone: "Europe/London" },
  { name: "Canada", slug: "canada", path: "canada", type: "COUNTRY", countryCode: "CA", timezone: "America/Toronto" },
  { name: "Australia", slug: "australia", path: "australia", type: "COUNTRY", countryCode: "AU", timezone: "Australia/Sydney" },
  { name: "Germany", slug: "germany", path: "germany", type: "COUNTRY", countryCode: "DE", timezone: "Europe/Berlin" },
  { name: "France", slug: "france", path: "france", type: "COUNTRY", countryCode: "FR", timezone: "Europe/Paris" },
  { name: "Japan", slug: "japan", path: "japan", type: "COUNTRY", countryCode: "JP", timezone: "Asia/Tokyo" },
  { name: "Brazil", slug: "brazil", path: "brazil", type: "COUNTRY", countryCode: "BR", timezone: "America/Sao_Paulo" }
];

async function seedLocations() {
  const byPath = new Map<string, { id: string }>();
  for (const location of LOCATIONS) {
    const segments = location.path.split("/");
    const parentPath = segments.length > 1 ? segments.slice(0, -1).join("/") : null;
    const parent = parentPath ? byPath.get(parentPath) : null;
    if (parentPath && !parent) {
      throw new Error(`Parent location not seeded: ${parentPath}`);
    }
    const saved = await prisma.location.upsert({
      where: { path: location.path },
      create: {
        name: location.name,
        slug: location.slug,
        path: location.path,
        type: location.type,
        parentId: parent?.id ?? null,
        countryCode: location.countryCode,
        timezone: location.timezone,
        isActive: true
      },
      update: {
        name: location.name,
        slug: location.slug,
        type: location.type,
        parentId: parent?.id ?? null,
        countryCode: location.countryCode,
        timezone: location.timezone
      }
    });
    byPath.set(location.path, saved);
  }
  return byPath;
}

async function seedProviders() {
  const geos = (process.env.GOOGLE_TRENDS_GEOS ?? "US,IN,GB,CA,AU,DE,FR,JP,BR")
    .split(",")
    .map((geo) => geo.trim().toUpperCase())
    .filter(Boolean);

  const adapters = listProviderAdapters();
  const mockEnabled = process.env.MOCK_PROVIDER_ENABLED !== "false";
  const googleEnabled = process.env.GOOGLE_TRENDS_RSS_ENABLED === "true";

  for (const adapter of adapters) {
    const enabled = adapter.key === "mock" ? mockEnabled : googleEnabled;
    const coverage =
      adapter.key === "mock"
        ? {
            worldwide: true,
            levels: ["WORLD", "COUNTRY", "STATE", "CITY"],
            countries: "all seeded locations",
            note: "Clearly labelled demo data. Not real search data."
          }
        : {
            worldwide: false,
            levels: ["COUNTRY"],
            countries: geos,
            note: "Public Google Trends RSS, country-level only. Review Google terms before enabling."
          };

    await prisma.provider.upsert({
      where: { key: adapter.key },
      create: {
        key: adapter.key,
        name: adapter.name,
        description: adapter.description,
        enabled,
        isMock: adapter.isMock,
        homepageUrl: adapter.homepageUrl ?? null,
        coverage,
        periods: [...adapter.capabilities.periods],
        geographies: [...adapter.capabilities.geographies]
      },
      update: {
        name: adapter.name,
        description: adapter.description,
        isMock: adapter.isMock,
        homepageUrl: adapter.homepageUrl ?? null,
        coverage,
        periods: [...adapter.capabilities.periods],
        geographies: [...adapter.capabilities.geographies],
        enabled
      }
    });
  }
}

async function seedInsights() {
  const trends = await prisma.trend.findMany({
    where: { sourceProvider: "mock" },
    include: {
      location: { select: { name: true } },
      articles: {
        orderBy: { relevanceScore: "desc" },
        include: { article: true }
      }
    }
  });

  for (const trend of trends) {
    const sources = trend.articles.map(({ article }) => article);
    if (sources.length === 0) continue;
    const developments = sources.slice(0, 3).map(
      (article) => `Sample article: “${article.title}” (${article.publisher}).`
    );

    await prisma.topicInsight.upsert({
      where: { trendId: trend.id },
      create: {
        trendId: trend.id,
        explanation: `${trend.keyword} appears in the ${trend.location.name} demo feed under ${trend.category}. This product-demo summary is derived only from the sample article metadata linked below.`,
        whyTrending: `The demo dataset labels this topic as active in ${trend.location.name}. It does not assert a real-world cause, search surge, or city-level ranking. Connect an authorised provider and the optional AI summariser for live analysis.`,
        developments,
        relatedKeywords: trend.relatedQueries.slice(0, 4),
        sourceArticleIds: sources.slice(0, 3).map((article) => article.id),
        provider: "demo-editorial",
        model: null,
        isAiGenerated: false,
        isDemo: true
      },
      update: {
        explanation: `${trend.keyword} appears in the ${trend.location.name} demo feed under ${trend.category}. This product-demo summary is derived only from the sample article metadata linked below.`,
        whyTrending: `The demo dataset labels this topic as active in ${trend.location.name}. It does not assert a real-world cause, search surge, or city-level ranking. Connect an authorised provider and the optional AI summariser for live analysis.`,
        developments,
        relatedKeywords: trend.relatedQueries.slice(0, 4),
        sourceArticleIds: sources.slice(0, 3).map((article) => article.id),
        provider: "demo-editorial",
        model: null,
        isAiGenerated: false,
        isDemo: true,
        generatedAt: new Date()
      }
    });
  }
}

async function seedJobs() {
  await prisma.ingestionJob.deleteMany({ where: { triggeredBy: "seed" } });
  await prisma.ingestionJob.create({
    data: {
      type: "INGEST",
      status: "SUCCEEDED",
      providerKey: "mock",
      triggeredBy: "seed",
      attempts: 1,
      maxAttempts: 3,
      startedAt: new Date(Date.now() - 8000),
      finishedAt: new Date(),
      stats: {
        providersRun: 1,
        note: "Initial demo dataset seed. This job is sample operational history."
      }
    }
  });
}

async function main() {
  console.info("Seeding TrendScope demo data…");
  await seedLocations();
  await seedProviders();
  const stats = await runIngestion({ providerKeys: ["mock"], now: new Date() });
  await seedInsights();
  await seedJobs();

  await prisma.systemStatus.upsert({
    where: { key: "seed" },
    create: {
      key: "seed",
      value: {
        lastSeedAt: new Date().toISOString(),
        demo: true,
        trendCount: stats.trendsUpserted
      }
    },
    update: {
      value: {
        lastSeedAt: new Date().toISOString(),
        demo: true,
        trendCount: stats.trendsUpserted
      }
    }
  });

  const [trends, articles, snapshots, locations] = await Promise.all([
    prisma.trend.count(),
    prisma.article.count(),
    prisma.trendSnapshot.count(),
    prisma.location.count()
  ]);

  console.info(
    `Seed complete: ${trends} trends, ${articles} articles, ${snapshots} snapshots, ${locations} locations.`
  );
  console.info("All seeded trends are DEMO DATA and are labelled as such in the UI.");
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
