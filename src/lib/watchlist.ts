import { getMomentum, type MomentumSignal } from "@/lib/momentum";

export const WATCHLIST_KEY = "trendscope-watchlist-v1";
export const WATCHLIST_EVENT = "trendscope:watchlist";
export const WATCHLIST_LIMIT = 50;

export type WatchableTrend = {
  id: string;
  keyword: string;
  slug: string;
  category: string;
  location: { name: string; path: string };
  isDemo: boolean;
  searchInterest: number | null;
  trendGrowth: number | null;
  articleCount: number;
  firstDetectedAt?: string;
  lastDetectedAt?: string;
  momentum?: MomentumSignal;
};

export type SavedTrend = {
  id: string;
  keyword: string;
  slug: string;
  category: string;
  locationName: string;
  locationPath: string;
  isDemo: boolean;
  searchInterest: number | null;
  trendGrowth: number | null;
  articleCount: number;
  firstDetectedAt: string | null;
  lastDetectedAt: string | null;
  momentum: MomentumSignal;
  savedAt: string;
};

export function toSavedTrend(trend: WatchableTrend): SavedTrend {
  return {
    id: trend.id,
    keyword: trend.keyword,
    slug: trend.slug,
    category: trend.category,
    locationName: trend.location.name,
    locationPath: trend.location.path,
    isDemo: trend.isDemo,
    searchInterest: trend.searchInterest,
    trendGrowth: trend.trendGrowth,
    articleCount: trend.articleCount,
    firstDetectedAt: trend.firstDetectedAt ?? null,
    lastDetectedAt: trend.lastDetectedAt ?? null,
    momentum:
      trend.momentum ??
      getMomentum({
        trendGrowth: trend.trendGrowth,
        firstDetectedAt: trend.firstDetectedAt,
        lastDetectedAt: trend.lastDetectedAt
      }),
    savedAt: new Date().toISOString()
  };
}

function isSavedTrend(value: unknown): value is SavedTrend {
  if (!value || typeof value !== "object") return false;
  const item = value as Partial<SavedTrend>;
  return (
    typeof item.id === "string" &&
    typeof item.keyword === "string" &&
    typeof item.slug === "string" &&
    typeof item.locationPath === "string" &&
    typeof item.savedAt === "string"
  );
}

export function readWatchlist(): SavedTrend[] {
  if (typeof window === "undefined") return [];
  try {
    const parsed = JSON.parse(window.localStorage.getItem(WATCHLIST_KEY) ?? "[]");
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(isSavedTrend)
      .map((item) => ({
        ...item,
        firstDetectedAt: item.firstDetectedAt ?? null,
        lastDetectedAt: item.lastDetectedAt ?? null,
        momentum:
          item.momentum ??
          getMomentum({
            trendGrowth: item.trendGrowth,
            firstDetectedAt: item.firstDetectedAt,
            lastDetectedAt: item.lastDetectedAt
          })
      }))
      .slice(0, WATCHLIST_LIMIT);
  } catch {
    return [];
  }
}

export function writeWatchlist(items: SavedTrend[]) {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(WATCHLIST_KEY, JSON.stringify(items.slice(0, WATCHLIST_LIMIT)));
  window.dispatchEvent(new Event(WATCHLIST_EVENT));
}

export function toggleSavedTrend(items: SavedTrend[], trend: WatchableTrend): SavedTrend[] {
  const existing = items.find((item) => item.id === trend.id);
  if (existing) return items.filter((item) => item.id !== trend.id);
  return [toSavedTrend(trend), ...items].slice(0, WATCHLIST_LIMIT);
}
