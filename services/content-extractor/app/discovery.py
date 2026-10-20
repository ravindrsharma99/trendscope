from __future__ import annotations

import os
from datetime import datetime, timezone
from urllib.parse import quote_plus, urlparse

import feedparser
import httpx

from .extractor import fetch_and_extract
from .models import DiscoveredArticle, DiscoverRequest, DiscoverResponse
from .security import USER_AGENT, UnsafeUrlError, robots_allowed, validate_public_url
from .text_utils import canonicalize_url, clean_text, strip_html

DEFAULT_RSS_TEMPLATE = (
    "https://news.google.com/rss/search?q={query}&hl=en-US&gl={geo}&ceid={geo}:en"
)
MAX_FEED_BYTES = 2_000_000


def feed_url(topic: str, geo: str) -> str:
    template = os.environ.get("NEWS_RSS_TEMPLATE", DEFAULT_RSS_TEMPLATE)
    return (
        template.replace("{query}", quote_plus(topic))
        .replace("{geo}", quote_plus(geo.upper()))
    )


def _entry_published(entry: dict) -> datetime | None:
    parsed = entry.get("published_parsed") or entry.get("updated_parsed")
    if parsed:
        try:
            return datetime(*parsed[:6], tzinfo=timezone.utc)
        except (ValueError, TypeError):
            return None
    return None


def parse_feed_entries(content: bytes, limit: int = 20) -> list[DiscoveredArticle]:
    feed = feedparser.parse(content)
    articles: list[DiscoveredArticle] = []
    seen: set[str] = set()

    for entry in feed.entries[: max(limit * 2, limit)]:
        title = clean_text(entry.get("title"), 500)
        link = clean_text(entry.get("link"), 2048)
        if not title or not link:
            continue

        canonical = canonicalize_url(link)
        if canonical in seen:
            continue
        seen.add(canonical)

        source = entry.get("source")
        publisher = "Unknown publisher"
        if isinstance(source, dict) and source.get("title"):
            publisher = clean_text(str(source["title"]), 200) or publisher
        elif entry.get("author"):
            publisher = clean_text(str(entry["author"]), 200) or publisher

        summary = strip_html(entry.get("summary") or entry.get("description"))
        if summary:
            summary = clean_text(summary, 320)

        articles.append(
            DiscoveredArticle(
                title=title,
                url=link,
                canonical_url=canonical,
                publisher=publisher,
                author=None,
                published_at=_entry_published(entry),
                summary=summary,
                text=None,
                language=None,
                discovery_source="rss",
            )
        )
        if len(articles) >= limit:
            break

    return articles


async def discover_articles(request: DiscoverRequest) -> DiscoverResponse:
    warnings: list[str] = []
    url = feed_url(request.topic, request.geo)
    validate_public_url(url)

    async with httpx.AsyncClient(
        headers={"User-Agent": USER_AGENT, "Accept": "application/rss+xml, application/xml, text/xml"},
        follow_redirects=True,
        max_redirects=3,
        timeout=httpx.Timeout(20.0, connect=8.0),
    ) as client:
        if not await robots_allowed(url, client):
            raise PermissionError("robots.txt disallows the configured news feed.")
        response = await client.get(url)
        if response.status_code >= 400:
            raise RuntimeError(f"News feed returned HTTP {response.status_code}.")
        if len(response.content) > MAX_FEED_BYTES:
            raise RuntimeError("News feed exceeds the size limit.")
        content = response.content

    articles = parse_feed_entries(content, request.limit)

    extracted = 0
    if request.extract and articles:
        allow_text = os.environ.get("ALLOW_FULL_TEXT_RETURN", "false").lower() == "true"
        for article in articles[: min(3, len(articles))]:
            try:
                enriched, text_retained = await fetch_and_extract(
                    article.url,
                    include_text=True,
                    allow_text_return=allow_text,
                )
                article.title = enriched.title
                article.canonical_url = enriched.canonical_url
                article.publisher = enriched.publisher
                article.author = enriched.author
                article.published_at = enriched.published_at or article.published_at
                article.summary = enriched.summary or article.summary
                article.text = enriched.text
                article.content_hash = enriched.content_hash
                article.language = enriched.language
                article.discovery_source = "rss+extract"
                extracted += 1
                if not text_retained:
                    warnings.append(
                        f"Full text omitted for {urlparse(article.url).netloc}; permission flag is off."
                    )
            except (UnsafeUrlError, PermissionError, RuntimeError, httpx.HTTPError) as exc:
                warnings.append(f"Could not extract {urlparse(article.url).netloc}: {exc}")

    # Deduplicate again after extraction, where canonical URLs may have changed.
    unique: dict[str, DiscoveredArticle] = {}
    for article in articles:
        key = article.canonical_url
        if key not in unique:
            unique[key] = article
    final_articles = list(unique.values())[: request.limit]

    return DiscoverResponse(
        articles=final_articles,
        warnings=warnings,
        source=urlparse(url).netloc,
        topic=request.topic,
        geo=request.geo,
        extracted=extracted,
    )
