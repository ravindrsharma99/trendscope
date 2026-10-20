import { describe, expect, it } from "vitest";
import { parseGoogleTrendsRss } from "@/lib/providers/google-trends-rss";

const SAMPLE_RSS = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:ht="https://trends.google.com/trending/rss">
  <channel>
    <title>Daily Search Trends</title>
    <item>
      <title>transit line opening</title>
      <ht:approx_traffic>2,000+</ht:approx_traffic>
      <pubDate>Mon, 19 Oct 2026 08:00:00 GMT</pubDate>
      <link>https://trends.google.com/trends/explore?q=transit%20line&amp;geo=US</link>
      <ht:news_item>
        <ht:news_item_title>City opens new transit line</ht:news_item_title>
        <ht:news_item_url>https://news.example.org/transit</ht:news_item_url>
        <ht:news_item_source>Sample Daily</ht:news_item_source>
        <ht:news_item_snippet>A new line opened Monday.</ht:news_item_snippet>
      </ht:news_item>
    </item>
    <item>
      <title>weather alert</title>
      <ht:approx_traffic>500+</ht:approx_traffic>
      <link>https://trends.google.com/trends/explore?q=weather&amp;geo=US</link>
    </item>
  </channel>
</rss>`;

describe("GoogleTrendsRssProvider parser", () => {
  it("normalizes current RSS rows without inventing unsupported metrics", () => {
    const trends = parseGoogleTrendsRss(SAMPLE_RSS, {
      locationPath: "united-states",
      geo: "US",
      now: new Date("2026-10-19T12:00:00Z")
    });

    expect(trends).toHaveLength(2);
    const [transit, weather] = trends;

    expect(transit.keyword).toBe("transit line opening");
    expect(transit.category).toBe("General");
    expect(transit.locationPath).toBe("united-states");
    expect(transit.searchInterest).toBeNull();
    expect(transit.trendGrowth).toBeNull();
    expect(transit.sourceMetricLabel).toBe("2,000+ searches");
    expect(transit.timeline).toEqual([]);
    expect(transit.sourceUrl).toContain("trends.google.com");
    expect(transit.sourceTrendId.startsWith("google-rss-")).toBe(true);

    expect(transit.articles).toHaveLength(1);
    expect(transit.articles?.[0]).toMatchObject({
      title: "City opens new transit line",
      canonicalUrl: "https://news.example.org/transit",
      publisher: "Sample Daily"
    });
    expect(transit.articles?.[0].summary).toBe("A new line opened Monday.");

    expect(weather.articles).toEqual([]);
  });

  it("returns an empty list for malformed documents", () => {
    expect(
      parseGoogleTrendsRss("<not-rss />", {
        locationPath: "united-states",
        geo: "US",
        now: new Date()
      })
    ).toEqual([]);
  });
});
