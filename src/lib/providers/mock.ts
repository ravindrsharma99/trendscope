import { slugify, stableHash } from "@/lib/slug";
import type {
  FetchTrendsContext,
  ProviderArticle,
  ProviderTrend,
  TrendProvider
} from "@/lib/providers/types";

type Topic = {
  keyword: string;
  category: string;
  angle: string;
};

const CURATED_TOPICS: Record<string, Topic[]> = {
  world: [
    { keyword: "Global climate summit", category: "Environment", angle: "international climate negotiations" },
    { keyword: "Artificial intelligence rules", category: "Technology", angle: "AI governance and safety" },
    { keyword: "Champions League draw", category: "Sports", angle: "the next round of European football" },
    { keyword: "Oil prices outlook", category: "Business", angle: "energy markets and household costs" },
    { keyword: "Weekend box office", category: "Entertainment", angle: "cinema releases and audience numbers" },
    { keyword: "Smartphone launch season", category: "Technology", angle: "new consumer devices" }
  ],
  india: [
    { keyword: "Monsoon withdrawal update", category: "Weather", angle: "the seasonal weather transition" },
    { keyword: "Cricket squad announcement", category: "Sports", angle: "the national team selection" },
    { keyword: "Metro expansion approval", category: "News", angle: "urban transport investment" },
    { keyword: "EV charging network", category: "Business", angle: "electric vehicle infrastructure" },
    { keyword: "Festival travel bookings", category: "Travel", angle: "holiday travel demand" },
    { keyword: "Air quality advisory", category: "Health", angle: "air pollution and public health guidance" }
  ],
  "india/punjab": [
    { keyword: "Punjab crop procurement", category: "News", angle: "the agricultural procurement cycle" },
    { keyword: "Winter fog advisory", category: "Weather", angle: "visibility and travel conditions" },
    { keyword: "State tourism circuit", category: "Travel", angle: "heritage and cultural tourism" },
    { keyword: "Local cricket league", category: "Sports", angle: "regional cricket fixtures" }
  ],
  "india/punjab/jalandhar": [
    { keyword: "Jalandhar road repairs", category: "News", angle: "city road maintenance work" },
    { keyword: "City sports meet", category: "Sports", angle: "local athletics events" },
    { keyword: "Weekend weather alert", category: "Weather", angle: "the local weekend forecast" }
  ],
  "india/punjab/amritsar": [
    { keyword: "Heritage walk expansion", category: "Travel", angle: "heritage tourism routes" },
    { keyword: "Airport shuttle update", category: "Travel", angle: "airport ground transport" }
  ],
  "india/punjab/ludhiana": [
    { keyword: "Textile expo returns", category: "Business", angle: "the regional textile industry" },
    { keyword: "Flyover traffic plan", category: "News", angle: "city traffic management" }
  ],
  "india/himachal-pradesh": [
    { keyword: "Himachal snowfall forecast", category: "Weather", angle: "mountain weather conditions" },
    { keyword: "Apple harvest season", category: "Business", angle: "the horticulture harvest" },
    { keyword: "Tourism safety rules", category: "Travel", angle: "visitor safety guidance" },
    { keyword: "Mountain road closures", category: "News", angle: "high-altitude road access" }
  ],
  "india/himachal-pradesh/shimla": [
    { keyword: "Shimla water supply plan", category: "News", angle: "municipal water services" },
    { keyword: "Winter carnival dates", category: "Entertainment", angle: "the seasonal cultural festival" }
  ],
  "india/himachal-pradesh/dharamshala": [
    { keyword: "Trekking trail reopening", category: "Travel", angle: "outdoor routes and access" },
    { keyword: "Dharamshala film festival", category: "Entertainment", angle: "the local film programme" }
  ],
  "india/maharashtra": [
    { keyword: "Monsoon recovery plan", category: "News", angle: "post-monsoon public works" },
    { keyword: "Mumbai marathon route", category: "Sports", angle: "the annual road race" },
    { keyword: "Tech hiring outlook", category: "Business", angle: "technology sector employment" },
    { keyword: "Coastal clean-up drive", category: "Environment", angle: "coastal conservation" }
  ],
  "india/maharashtra/mumbai": [
    { keyword: "Mumbai local train update", category: "News", angle: "suburban rail services" },
    { keyword: "Art district opening", category: "Entertainment", angle: "a new cultural venue" },
    { keyword: "Weekend traffic advisory", category: "News", angle: "city traffic conditions" }
  ],
  "india/delhi": [
    { keyword: "Delhi air quality measure", category: "Health", angle: "air quality management" },
    { keyword: "Metro new line opening", category: "News", angle: "public transport expansion" },
    { keyword: "Winter festival guide", category: "Entertainment", angle: "seasonal cultural events" },
    { keyword: "Startup policy review", category: "Business", angle: "support for new businesses" }
  ],
  "india/karnataka": [
    { keyword: "Bengaluru tech summit", category: "Technology", angle: "the regional technology sector" },
    { keyword: "Cauvery water release", category: "News", angle: "water resource management" },
    { keyword: "Startup funding trends", category: "Business", angle: "venture investment activity" }
  ],
  "india/karnataka/bengaluru": [
    { keyword: "Outer ring road traffic", category: "News", angle: "city traffic and commuting" },
    { keyword: "Bengaluru music festival", category: "Entertainment", angle: "live music programming" },
    { keyword: "Electric bus rollout", category: "Environment", angle: "clean public transport" }
  ],
  "united-states": [
    { keyword: "Presidential debate schedule", category: "Politics", angle: "the national political calendar" },
    { keyword: "Federal rate decision", category: "Business", angle: "monetary policy and borrowing costs" },
    { keyword: "NFL weekend results", category: "Sports", angle: "professional football fixtures" },
    { keyword: "Storm outlook", category: "Weather", angle: "severe weather preparation" },
    { keyword: "Streaming awards", category: "Entertainment", angle: "television and streaming recognition" }
  ],
  "united-states/california": [
    { keyword: "Wildfire preparedness", category: "Weather", angle: "seasonal fire readiness" },
    { keyword: "High-speed rail update", category: "News", angle: "state infrastructure planning" },
    { keyword: "Tech layoffs tracker", category: "Business", angle: "technology employment changes" },
    { keyword: "Coastal storm warning", category: "Weather", angle: "coastal weather conditions" }
  ],
  "united-states/california/los-angeles": [
    { keyword: "LA transit expansion", category: "News", angle: "regional transit projects" },
    { keyword: "Film festival lineup", category: "Entertainment", angle: "the local film programme" }
  ],
  "united-states/california/san-francisco": [
    { keyword: "AI startup conference", category: "Technology", angle: "the local AI startup ecosystem" },
    { keyword: "Bay Area housing plan", category: "News", angle: "regional housing policy" }
  ],
  "united-states/new-york": [
    { keyword: "State budget talks", category: "Politics", angle: "state fiscal negotiations" },
    { keyword: "Broadway season", category: "Entertainment", angle: "the theatre calendar" },
    { keyword: "Upstate snow forecast", category: "Weather", angle: "regional winter weather" }
  ],
  "united-states/new-york/new-york-city": [
    { keyword: "Subway service changes", category: "News", angle: "weekend transit maintenance" },
    { keyword: "Holiday market opening", category: "Entertainment", angle: "the seasonal market calendar" }
  ],
  "united-kingdom": [
    { keyword: "Premier League results", category: "Sports", angle: "the latest football results" },
    { keyword: "Autumn budget outlook", category: "Politics", angle: "the national fiscal statement" },
    { keyword: "Rail strike update", category: "News", angle: "rail service disruption" },
    { keyword: "Storm warning", category: "Weather", angle: "severe weather guidance" }
  ],
  canada: [
    { keyword: "Housing policy update", category: "Politics", angle: "national housing policy" },
    { keyword: "Hockey season preview", category: "Sports", angle: "the professional hockey season" },
    { keyword: "Wildfire season review", category: "Environment", angle: "the annual fire season" }
  ],
  australia: [
    { keyword: "Cricket summer schedule", category: "Sports", angle: "the domestic and international cricket calendar" },
    { keyword: "Interest rate outlook", category: "Business", angle: "monetary policy and mortgages" },
    { keyword: "Bushfire preparedness", category: "Environment", angle: "community fire readiness" }
  ],
  germany: [
    { keyword: "Coalition budget talks", category: "Politics", angle: "the federal budget process" },
    { keyword: "Auto sector outlook", category: "Business", angle: "the automotive industry" },
    { keyword: "Berlin transit upgrade", category: "News", angle: "public transport improvements" }
  ],
  france: [
    { keyword: "Budget negotiations", category: "Politics", angle: "the national budget debate" },
    { keyword: "Paris museum reopening", category: "Entertainment", angle: "a cultural institution reopening" },
    { keyword: "Wine harvest report", category: "Business", angle: "the annual wine harvest" }
  ],
  japan: [
    { keyword: "Tokyo election preview", category: "Politics", angle: "the metropolitan election" },
    { keyword: "Bullet train upgrade", category: "News", angle: "rail infrastructure improvements" },
    { keyword: "Anime box office", category: "Entertainment", angle: "animated film performance" }
  ],
  brazil: [
    { keyword: "Amazon conservation summit", category: "Environment", angle: "regional conservation policy" },
    { keyword: "Football cup final", category: "Sports", angle: "the domestic cup final" },
    { keyword: "Currency outlook", category: "Business", angle: "currency and inflation trends" }
  ]
};

const PUBLISHERS = ["Demo Newsroom", "Sample Daily", "Example Wire", "Mock City Desk"];

function hash32(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function mulberry32(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function fallbackTopics(locationName: string): Topic[] {
  return [
    { keyword: `${locationName} weather outlook`, category: "Weather", angle: "the local forecast" },
    { keyword: `${locationName} weekend events`, category: "Entertainment", angle: "local events and activities" },
    { keyword: `${locationName} transit update`, category: "News", angle: "local transport services" }
  ];
}

function buildTimeline(
  now: Date,
  interest: number,
  growth: number | null,
  seed: number
): { recordedAt: Date; interestValue: number }[] {
  const random = mulberry32(seed);
  const points = 121;
  const stepMs = 6 * 60 * 60 * 1000;
  const slope = ((growth ?? 12) / 100) * (interest * 0.35);
  const wave = 5 + random() * 8;

  return Array.from({ length: points }, (_, index) => {
    const progress = index / (points - 1);
    const noise = (random() - 0.5) * 6;
    const value =
      interest -
      slope * (1 - progress) +
      Math.sin(progress * Math.PI * 4 + seed % 10) * wave * (1 - progress * 0.4) +
      noise;
    return {
      recordedAt: new Date(now.getTime() - (points - 1 - index) * stepMs),
      interestValue: Math.max(3, Math.min(100, Math.round(value * 10) / 10))
    };
  });
}

function buildArticles(
  keyword: string,
  locationPath: string,
  now: Date,
  count: number,
  seed: number
): ProviderArticle[] {
  return Array.from({ length: count }, (_, index) => {
    const publisher = PUBLISHERS[(seed + index) % PUBLISHERS.length];
    const baseSlug = `${slugify(keyword)}-${slugify(locationPath.split("/").at(-1) ?? "world")}-${index + 1}`;
    return {
      title: `${keyword}: ${index === 0 ? "what we know" : index === 1 ? "latest updates" : "context and background"}`,
      canonicalUrl: `https://example.com/trendscope-demo/${baseSlug}`,
      publisher,
      author: index === 1 ? "Demo Staff" : null,
      publishedAt: new Date(now.getTime() - (index + 1) * 3 * 60 * 60 * 1000),
      summary:
        "Sample article metadata for the TrendScope demo dataset. This is not a real news report and no publisher article text is reproduced.",
      language: "en"
    };
  });
}

export class MockTrendProvider implements TrendProvider {
  key = "mock";
  name = "Demo dataset";
  description =
    "Deterministic sample trends for product development. Not real search data. Clearly labelled throughout the UI.";
  isMock = true;
  homepageUrl = "https://example.com/trendscope-demo";
  capabilities = {
    periods: ["4h", "24h", "7d", "30d"] as const,
    geographies: ["WORLD", "COUNTRY", "STATE", "CITY"] as const,
    notes:
      "Demo provider supports every location level and time window so the complete product can be evaluated offline."
  };

  async fetchTrends({ locations, now }: FetchTrendsContext): Promise<ProviderTrend[]> {
    const trends: ProviderTrend[] = [];

    for (const location of locations) {
      const topics = CURATED_TOPICS[location.path] ?? fallbackTopics(location.name);
      topics.forEach((topic, index) => {
        const seed = hash32(`${location.path}:${topic.keyword}`);
        const random = mulberry32(seed);
        const interest = Math.round((42 + random() * 54) * 10) / 10;
        const hasGrowth = seed % 8 !== 0;
        const growth = hasGrowth ? Math.round(((seed >>> 7) % 125) - 35) : null;
        const ageBucket = seed % 100;
        const ageHours =
          ageBucket < 35
            ? 2 + (seed % 90) / 60
            : ageBucket < 70
              ? 5 + (seed % 18)
              : ageBucket < 92
                ? 25 + (seed % 110)
                : 200 + (seed % 450);
        const lastDetectedAt = new Date(now.getTime() - ageHours * 60 * 60 * 1000);
        const firstDetectedAt = new Date(
          lastDetectedAt.getTime() - (7 + (seed % 24)) * 24 * 60 * 60 * 1000
        );
        const timeline = buildTimeline(now, interest, growth, seed);
        const articleCount = 2 + (seed % 3);
        const locationSlug = location.path.split("/").at(-1) ?? "world";

        trends.push({
          keyword: topic.keyword,
          category: topic.category,
          locationPath: location.path,
          sourceTrendId: `mock-${stableHash(`${location.path}:${topic.keyword}`)}`,
          sourceUrl: `https://example.com/trendscope-demo/trends/${slugify(topic.keyword)}-${locationSlug}`,
          sourceMetricLabel: "Relative interest (demo)",
          searchInterest: interest,
          trendGrowth: growth,
          relatedQueries: [
            `${topic.keyword} news`,
            `${topic.keyword} updates`,
            `${topic.keyword} explained`,
            `${topic.keyword} ${location.name}`
          ],
          firstDetectedAt,
          lastDetectedAt,
          timeline,
          articles: buildArticles(topic.keyword, location.path, now, articleCount, seed + index)
        });
      });
    }

    return trends;
  }
}
