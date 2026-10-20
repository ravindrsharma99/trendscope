import { describe, expect, it } from "vitest";
import { MockTrendProvider } from "@/lib/providers/mock";

const now = new Date("2026-10-19T12:00:00.000Z");

const locations = [
  {
    id: "loc-world",
    name: "Worldwide",
    slug: "world",
    path: "world",
    type: "WORLD" as const,
    countryCode: null
  },
  {
    id: "loc-in",
    name: "India",
    slug: "india",
    path: "india",
    type: "COUNTRY" as const,
    countryCode: "IN"
  },
  {
    id: "loc-punjab",
    name: "Punjab",
    slug: "punjab",
    path: "india/punjab",
    type: "STATE" as const,
    countryCode: "IN"
  }
];

describe("MockTrendProvider", () => {
  it("declares demo status and full geographic coverage", () => {
    const provider = new MockTrendProvider();
    expect(provider.isMock).toBe(true);
    expect(provider.capabilities.geographies).toContain("CITY");
    expect(provider.capabilities.periods).toEqual(["4h", "24h", "7d", "30d"]);
  });

  it("returns deterministic, labelled trends with timelines and article metadata", async () => {
    const provider = new MockTrendProvider();
    const first = await provider.fetchTrends({ locations, now });
    const second = await provider.fetchTrends({ locations, now });

    expect(first.length).toBeGreaterThan(0);
    expect(first).toEqual(second);
    expect(first.every((trend) => trend.sourceTrendId.startsWith("mock-"))).toBe(true);

    const world = first.find((trend) => trend.locationPath === "world");
    expect(world).toBeDefined();
    expect(world!.timeline).toHaveLength(121);
    expect(world!.searchInterest).toBeGreaterThanOrEqual(0);
    expect(world!.searchInterest).toBeLessThanOrEqual(100);
    expect(world!.articles?.length).toBeGreaterThan(0);
    expect(world!.articles?.[0].canonicalUrl).toContain("example.com/trendscope-demo/");
    expect(world!.articles?.[0].summary).toContain("Sample article metadata");
  });

  it("returns city-level rows only for requested locations", async () => {
    const provider = new MockTrendProvider();
    const trends = await provider.fetchTrends({ locations, now });
    const paths = new Set(trends.map((trend) => trend.locationPath));
    expect(paths).toEqual(new Set(["world", "india", "india/punjab"]));
    expect(trends.some((trend) => trend.locationPath === "india/punjab")).toBe(true);
  });
});
