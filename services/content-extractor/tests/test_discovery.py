from __future__ import annotations

from app.discovery import parse_feed_entries


SAMPLE_RSS = b"""<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:media="http://search.yahoo.com/mrss/">
  <channel>
    <title>Sample News - Search</title>
    <item>
      <title>Transit line opens in the city - Sample Daily</title>
      <link>https://news.google.com/rss/articles/abc?oc=5</link>
      <pubDate>Mon, 19 Oct 2026 08:00:00 GMT</pubDate>
      <description>&lt;a href="https://news.google.com"&gt;Transit line opens&lt;/a&gt; &amp;nbsp; A new transit line opened.</description>
      <source url="https://sample.example.org">Sample Daily</source>
    </item>
    <item>
      <title>Transit line opens in the city - Sample Daily</title>
      <link>https://news.google.com/rss/articles/abc?oc=5</link>
      <pubDate>Mon, 19 Oct 2026 08:00:00 GMT</pubDate>
      <source url="https://sample.example.org">Sample Daily</source>
    </item>
    <item>
      <title>Weather alert issued - Example Wire</title>
      <link>https://news.google.com/rss/articles/def?oc=5</link>
      <pubDate>Mon, 19 Oct 2026 07:00:00 GMT</pubDate>
      <source url="https://example.org">Example Wire</source>
    </item>
  </channel>
</rss>
"""


def test_parses_feed_and_deduplicates_urls() -> None:
    articles = parse_feed_entries(SAMPLE_RSS, limit=5)

    assert len(articles) == 2
    assert articles[0].title.startswith("Transit line opens")
    assert articles[0].publisher == "Sample Daily"
    assert articles[0].published_at is not None
    assert articles[1].publisher == "Example Wire"
    assert articles[0].canonical_url == "https://news.google.com/rss/articles/abc?oc=5"


def test_respects_limit() -> None:
    articles = parse_feed_entries(SAMPLE_RSS, limit=1)
    assert len(articles) == 1
