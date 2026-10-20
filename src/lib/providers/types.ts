import type { TrendPeriod } from "@/lib/periods";

export type GeographicLevel = "WORLD" | "COUNTRY" | "STATE" | "CITY";

export type ProviderLocation = {
  id: string;
  name: string;
  slug: string;
  path: string;
  type: GeographicLevel;
  countryCode: string | null;
};

export type ProviderArticle = {
  title: string;
  canonicalUrl: string;
  publisher: string;
  author?: string | null;
  publishedAt?: Date | null;
  summary?: string | null;
  language?: string | null;
};

export type ProviderTimelinePoint = {
  recordedAt: Date;
  interestValue: number;
};

export type ProviderTrend = {
  keyword: string;
  category: string;
  locationPath: string;
  sourceTrendId: string;
  sourceUrl?: string | null;
  sourceMetricLabel?: string | null;
  searchInterest: number | null;
  trendGrowth: number | null;
  relatedQueries: string[];
  firstDetectedAt: Date;
  lastDetectedAt: Date;
  timeline: ProviderTimelinePoint[];
  articles?: ProviderArticle[];
};

export type ProviderCapabilities = {
  periods: readonly TrendPeriod[];
  geographies: readonly GeographicLevel[];
  notes: string;
};

export type FetchTrendsContext = {
  locations: ProviderLocation[];
  now: Date;
};

export interface TrendProvider {
  key: string;
  name: string;
  description: string;
  isMock: boolean;
  homepageUrl?: string;
  capabilities: ProviderCapabilities;
  fetchTrends(context: FetchTrendsContext): Promise<ProviderTrend[]>;
}

export class ProviderFetchError extends Error {
  constructor(
    message: string,
    public readonly providerKey: string,
    public readonly status?: number
  ) {
    super(message);
    this.name = "ProviderFetchError";
  }
}
