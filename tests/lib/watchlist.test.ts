import { describe, expect, it } from "vitest";
import { toggleSavedTrend, type WatchableTrend } from "@/lib/watchlist";

const trend: WatchableTrend = {
  id: "trend-1",
  keyword: "Test topic",
  slug: "test-topic",
  category: "News",
  location: { name: "India", path: "india" },
  isDemo: true,
  searchInterest: 71,
  trendGrowth: 20,
  articleCount: 2,
  firstDetectedAt: "2026-10-19T10:00:00.000Z",
  lastDetectedAt: "2026-10-20T10:00:00.000Z"
};

describe("watchlist helpers", () => {
  it("adds a trend and preserves its momentum context", () => {
    const next = toggleSavedTrend([], trend);
    expect(next).toHaveLength(1);
    expect(next[0].keyword).toBe("Test topic");
    expect(next[0].locationPath).toBe("india");
    expect(next[0].momentum.key).toBe("rising");
    expect(typeof next[0].savedAt).toBe("string");
  });

  it("removes the same trend when toggled again", () => {
    const saved = toggleSavedTrend([], trend);
    expect(toggleSavedTrend(saved, trend)).toEqual([]);
  });
});
