import { XMLParser } from "fast-xml-parser";
import { stableHash } from "@/lib/slug";
import {
  ProviderFetchError,
  type FetchTrendsContext,
  type ProviderArticle,
  type ProviderTrend,
  type TrendProvider
} from "@/lib/providers/types";

const USER_AGENT =
  "TrendScope/0.1 (demo trend research; contact: admin@example.com)";

function asArray<T>(value: T | T[] | undefined | null): T[] {
  if (value === undefined || value === null) return [];
  return Array.isArray(value) ? value : [value];
}

function readValue(node: Record<string, unknown>, keys: string[]): string | null {
  for (const key of keys) {
    const value = node[key];
    if (typeof value === "string" && value.trim()) return value.trim();
    if (typeof value === "number") return String(value);
  }
  return null;
}

export type GoogleTrendsRssParseContext = {
  locationPath: string;
  geo: string;
  now: Date;
};

/**
 * Parses the public Google Trends "Trending now" RSS document.
 *
 * The feed only supplies a current country-level ranking, approximate traffic,
 * and news headline metadata. It does not supply a normalized 0-100 interest
 * time series, so those fields remain null instead of being invented.
 */
export function parseGoogleTrendsRss(
  xml: string,
  context: GoogleTrendsRssParseContext
): ProviderTrend[] {
  const parser = new XMLParser({
    ignoreAttributes: false,
    attributeNamePrefix: "@_",
    removeNSPrefix: true,
    isArray: (name) => ["item", "news_item"].includes(name)
  });

  const doc = parser.parse(xml) as Record<string, unknown>;
  const rss = doc.rss as Record<string, unknown> | undefined;
  const channel = rss?.channel as Record<string, unknown> | undefined;
  const items = channel ? asArray(channel.item as Record<string, unknown>[]) : [];

  const trends: ProviderTrend[] = [];

  for (const item of items) {
    const keyword = readValue(item, ["title"]);
    if (!keyword) continue;

    const approximateTraffic = readValue(item, ["approx_traffic", "ht:approx_traffic"]);
    const link = readValue(item, ["link"]);
    const pubDate = readValue(item, ["pubDate"]);
    const publishedAt = pubDate ? new Date(pubDate) : null;
    const timestamp =
      publishedAt && !Number.isNaN(publishedAt.getTime()) ? publishedAt : context.now;

    const newsItems = asArray(item.news_item as Record<string, unknown>[] | undefined);
    const articles: ProviderArticle[] = [];

    for (const news of newsItems) {
      const title = readValue(news, ["news_item_title", "ht:news_item_title"]);
      const url = readValue(news, ["news_item_url", "ht:news_item_url"]);
      if (!title || !url) continue;
      const source =
        readValue(news, ["news_item_source", "ht:news_item_source"]) ??
        "Unknown publisher";
      const snippet = readValue(news, ["news_item_snippet", "ht:news_item_snippet"]);
      const newsDate = readValue(news, ["news_item_pubDate", "ht:news_item_pubDate"]);
      const newsPublished = newsDate ? new Date(newsDate) : null;
      articles.push({
        title,
        canonicalUrl: url,
        publisher: source,
        author: null,
        publishedAt:
          newsPublished && !Number.isNaN(newsPublished.getTime()) ? newsPublished : timestamp,
        // Public RSS metadata only. Full article text is never fetched here.
        summary: snippet ?? null,
        language: null
      });
    }

    trends.push({
      keyword,
      category: "General",
      locationPath: context.locationPath,
      sourceTrendId: `google-rss-${stableHash(`${link ?? ""}:${keyword}`)}`,
      sourceUrl: link,
      sourceMetricLabel: approximateTraffic ? `${approximateTraffic} searches` : null,
      searchInterest: null,
      trendGrowth: null,
      relatedQueries: [],
      firstDetectedAt: timestamp,
      lastDetectedAt: context.now,
      timeline: [],
      articles
    });
  }

  return trends;
}

export class GoogleTrendsRssProvider implements TrendProvider {
  key = "google-trends-rss";
  name = "Google Trends RSS";
  description =
    "Public, country-level Trending now RSS feed. No private API scraping, no anti-bot bypassing, and no fabricated city/state coverage. Disabled by default.";
  isMock = false;
  homepageUrl = "https://trends.google.com/trending?geo=US";
  capabilities = {
    periods: ["24h"] as const,
    geographies: ["COUNTRY"] as const,
    notes:
      "Public RSS supplies current country rankings and approximate traffic. It does not supply normalized interest history, growth percentages, states, or cities."
  };

  private readonly geos: string[];
  private readonly baseUrl: string;

  constructor(options?: { geos?: string[]; baseUrl?: string }) {
    this.geos = options?.geos ?? (process.env.GOOGLE_TRENDS_GEOS ?? "US,IN,GB")
      .split(",")
      .map((geo) => geo.trim().toUpperCase())
      .filter(Boolean);
    this.baseUrl =
      options?.baseUrl ??
      process.env.GOOGLE_TRENDS_RSS_BASE ??
      "https://trends.google.com/trending/rss";
  }

  async fetchTrends(context: FetchTrendsContext): Promise<ProviderTrend[]> {
    const countries = context.locations.filter(
      (location) =>
        location.type === "COUNTRY" &&
        location.countryCode &&
        this.geos.includes(location.countryCode.toUpperCase())
    );

    const results: ProviderTrend[] = [];

    for (const country of countries) {
      const geo = country.countryCode!.toUpperCase();
      const url = `${this.baseUrl}?geo=${encodeURIComponent(geo)}`;
      let response: Response;
      try {
        response = await fetch(url, {
          headers: { "User-Agent": USER_AGENT, Accept: "application/rss+xml, application/xml" },
          signal: AbortSignal.timeout(15_000),
          cache: "no-store"
        });
      } catch (error) {
        throw new ProviderFetchError(
          `Could not reach Google Trends RSS for ${geo}: ${(error as Error).message}`,
          this.key
        );
      }

      if (!response.ok) {
        throw new ProviderFetchError(
          `Google Trends RSS returned ${response.status} for ${geo}.`,
          this.key,
          response.status
        );
      }

      const xml = await response.text();
      results.push(
        ...parseGoogleTrendsRss(xml, {
          locationPath: country.path,
          geo,
          now: context.now
        })
      );
    }

    return results;
  }
}
