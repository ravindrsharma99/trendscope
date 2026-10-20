import { GoogleTrendsRssProvider } from "@/lib/providers/google-trends-rss";
import { MockTrendProvider } from "@/lib/providers/mock";
import type { TrendProvider } from "@/lib/providers/types";

const adapters: Record<string, TrendProvider> = {
  mock: new MockTrendProvider(),
  "google-trends-rss": new GoogleTrendsRssProvider()
};

export function getProviderAdapter(key: string): TrendProvider | null {
  return adapters[key] ?? null;
}

export function listProviderAdapters(): TrendProvider[] {
  return Object.values(adapters);
}

export function providerRegistryKeys(): string[] {
  return Object.keys(adapters);
}
