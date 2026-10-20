from __future__ import annotations

import hashlib
import json
from datetime import datetime
from urllib.parse import urljoin, urlparse

import httpx
from bs4 import BeautifulSoup

from .models import DiscoveredArticle
from .security import USER_AGENT, RobotsDeniedError, UnsafeUrlError, robots_allowed, validate_public_url
from .text_utils import canonicalize_url, clean_text, content_hash, parse_datetime, strip_html

MAX_BYTES = 2_500_000
MAX_TEXT_CHARS = 60_000

try:
    import trafilatura

    HAS_TRAFILATURA = True
except Exception:  # pragma: no cover - optional dependency fallback
    trafilatura = None
    HAS_TRAFILATURA = False


class ExtractionError(RuntimeError):
    pass


def _meta(soup: BeautifulSoup, names: list[str]) -> str | None:
    for name in names:
        tag = soup.find("meta", attrs={"property": name}) or soup.find(
            "meta", attrs={"name": name}
        )
        if tag and tag.get("content"):
            value = clean_text(str(tag.get("content")))
            if value:
                return value
    return None


def _json_ld_metadata(soup: BeautifulSoup) -> dict[str, str | None]:
    result: dict[str, str | None] = {}
    for script in soup.find_all("script", attrs={"type": "application/ld+json"}):
        try:
            raw = script.string or script.get_text()
            if not raw:
                continue
            data = json.loads(raw)
            objects = data if isinstance(data, list) else [data]
            for item in objects:
                if not isinstance(item, dict):
                    continue
                if not result.get("author"):
                    author = item.get("author")
                    if isinstance(author, dict):
                        result["author"] = clean_text(str(author.get("name") or ""))
                    elif isinstance(author, list) and author and isinstance(author[0], dict):
                        result["author"] = clean_text(str(author[0].get("name") or ""))
                    elif isinstance(author, str):
                        result["author"] = clean_text(author)
                if not result.get("published_at"):
                    result["published_at"] = clean_text(
                        str(item.get("datePublished") or item.get("dateCreated") or "")
                    )
                if not result.get("publisher"):
                    publisher = item.get("publisher")
                    if isinstance(publisher, dict):
                        result["publisher"] = clean_text(str(publisher.get("name") or ""))
        except (json.JSONDecodeError, TypeError, AttributeError):
            continue
    return result


def _readable_text(html: str, soup: BeautifulSoup) -> str | None:
    if HAS_TRAFILATURA:
        try:
            extracted = trafilatura.extract(
                html,
                include_comments=False,
                include_tables=False,
                favor_precision=True,
                output_format="txt",
            )
            cleaned = clean_text(extracted, MAX_TEXT_CHARS)
            if cleaned and len(cleaned) > 120:
                return cleaned
        except Exception:
            pass

    for tag in soup(
        [
            "script",
            "style",
            "noscript",
            "nav",
            "footer",
            "header",
            "aside",
            "form",
            "iframe",
            "svg",
            "button",
        ]
    ):
        tag.decompose()

    for selector in [
        "[role=navigation]",
        "[aria-label*=cookie i]",
        "[class*=cookie i]",
        "[class*=banner i]",
        "[class*=advert i]",
        "[class*=newsletter i]",
        "[class*=social i]",
    ]:
        for tag in soup.select(selector):
            tag.decompose()

    container = soup.find("article") or soup.find("main") or soup.body or soup
    return clean_text(container.get_text("\n", strip=True), MAX_TEXT_CHARS)


def extract_from_html(html: str, page_url: str) -> DiscoveredArticle:
    soup = BeautifulSoup(html, "html.parser")
    json_ld = _json_ld_metadata(soup)

    title = (
        _meta(soup, ["og:title", "twitter:title"])
        or (soup.title.get_text(strip=True) if soup.title else None)
        or (soup.find("h1").get_text(" ", strip=True) if soup.find("h1") else None)
    )
    if not title:
        raise ExtractionError("Could not determine an article title.")

    canonical_tag = soup.find("link", attrs={"rel": "canonical"})
    canonical_candidate = (
        canonical_tag.get("href") if canonical_tag and canonical_tag.get("href") else page_url
    )
    canonical = canonicalize_url(urljoin(page_url, str(canonical_candidate)))

    publisher = _meta(soup, ["og:site_name", "application-name"]) or json_ld.get("publisher")
    if not publisher:
        publisher = urlparse(canonical).netloc.removeprefix("www.") or "Unknown publisher"

    author = (
        _meta(soup, ["author", "article:author", "twitter:creator"])
        or json_ld.get("author")
    )
    published_raw = (
        _meta(
            soup,
            [
                "article:published_time",
                "datePublished",
                "date",
                "pubdate",
                "publish-date",
            ],
        )
        or json_ld.get("published_at")
    )
    published_at = parse_datetime(published_raw)

    description = _meta(
        soup,
        ["og:description", "twitter:description", "description"],
    )
    body = _readable_text(html, soup)
    summary = clean_text(description, 320)
    if not summary and body:
        summary = clean_text(body, 280)
    if not body:
        body = summary

    language_tag = soup.find("html")
    language = (
        clean_text(str(language_tag.get("lang"))) if language_tag and language_tag.get("lang") else None
    )

    digest_source = body or f"{title}\n{publisher}\n{canonical}"
    digest = hashlib.sha256(digest_source.encode("utf-8")).hexdigest()

    return DiscoveredArticle(
        title=clean_text(title, 500) or title,
        url=page_url,
        canonical_url=canonical,
        publisher=clean_text(publisher, 200) or "Unknown publisher",
        author=clean_text(author, 200),
        published_at=published_at,
        summary=summary,
        text=body,
        content_hash=digest or content_hash(title, publisher, body),
        language=language[:12] if language else None,
    )


async def fetch_and_extract(
    url: str,
    include_text: bool = False,
    allow_text_return: bool = False,
) -> tuple[DiscoveredArticle, bool]:
    validate_public_url(url)
    async with httpx.AsyncClient(
        headers={
            "User-Agent": USER_AGENT,
            "Accept": "text/html,application/xhtml+xml;q=0.9,*/*;q=0.1",
            "Accept-Language": "en-US,en;q=0.8",
        },
        follow_redirects=True,
        max_redirects=4,
        timeout=httpx.Timeout(20.0, connect=8.0),
    ) as client:
        if not await robots_allowed(url, client):
            raise RobotsDeniedError("robots.txt disallows this URL.")

        async with client.stream("GET", url) as response:
            if response.status_code >= 400:
                raise ExtractionError(f"Publisher returned HTTP {response.status_code}.")
            content_type = response.headers.get("content-type", "").split(";")[0].strip().lower()
            if content_type not in {"text/html", "application/xhtml+xml"}:
                raise ExtractionError(f"Unsupported content type: {content_type or 'unknown'}.")

            content_length = response.headers.get("content-length")
            if content_length and int(content_length) > MAX_BYTES:
                raise ExtractionError("Publisher document exceeds the size limit.")

            chunks: list[bytes] = []
            total = 0
            async for chunk in response.aiter_bytes():
                total += len(chunk)
                if total > MAX_BYTES:
                    raise ExtractionError("Publisher document exceeds the size limit.")
                chunks.append(chunk)

            final_url = str(response.url)
            if canonicalize_url(final_url) != canonicalize_url(url):
                validate_public_url(final_url)
                if not await robots_allowed(final_url, client):
                    raise RobotsDeniedError("robots.txt disallows the final redirected URL.")

            encoding = response.encoding or "utf-8"
            html = b"".join(chunks).decode(encoding, errors="replace")

    article = extract_from_html(html, final_url)
    text_retained = bool(include_text and allow_text_return and article.text)
    if not text_retained:
        article.text = None
    return article, text_retained
