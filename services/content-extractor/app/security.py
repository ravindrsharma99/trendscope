from __future__ import annotations

import ipaddress
import socket
import time
from urllib.parse import urlparse
from urllib.robotparser import RobotFileParser

import httpx

USER_AGENT = "TrendScopeBot/0.1 (+https://example.com/trendscope; respectful metadata ingestion)"
ROBOTS_TTL_SECONDS = 60 * 60
_robots_cache: dict[str, tuple[float, RobotFileParser | None]] = {}


class UnsafeUrlError(ValueError):
    """Raised when a URL could target a private or unsafe network destination."""


class RobotsDeniedError(PermissionError):
    """Raised when robots.txt disallows the requested fetch."""


def validate_public_url(url: str) -> str:
    parsed = urlparse(url.strip())
    if parsed.scheme not in {"http", "https"}:
        raise UnsafeUrlError("Only http and https URLs are permitted.")
    if parsed.username or parsed.password:
        raise UnsafeUrlError("URLs with embedded credentials are not permitted.")
    if not parsed.hostname:
        raise UnsafeUrlError("URL has no hostname.")
    if parsed.port not in {None, 80, 443}:
        raise UnsafeUrlError("Only standard web ports (80/443) are permitted.")

    hostname = parsed.hostname.strip().lower()
    if hostname in {"localhost", "localhost.localdomain"} or hostname.endswith(".local"):
        raise UnsafeUrlError("Local network hostnames are not permitted.")

    try:
        addresses = socket.getaddrinfo(hostname, parsed.port or (443 if parsed.scheme == "https" else 80))
    except socket.gaierror as exc:
        raise UnsafeUrlError(f"Could not resolve hostname: {hostname}") from exc

    for address in addresses:
        ip = ipaddress.ip_address(address[4][0])
        if not ip.is_global:
            raise UnsafeUrlError("Private, loopback, link-local, or reserved addresses are not permitted.")

    return parsed.geturl()


async def robots_allowed(url: str, client: httpx.AsyncClient) -> bool:
    parsed = urlparse(url)
    origin = f"{parsed.scheme}://{parsed.netloc}"
    now = time.monotonic()
    cached = _robots_cache.get(origin)
    if cached and cached[0] > now:
        parser = cached[1]
        return parser is None or parser.can_fetch(USER_AGENT, url)

    robots_url = f"{origin}/robots.txt"
    parser: RobotFileParser | None
    try:
        response = await client.get(
            robots_url,
            headers={"User-Agent": USER_AGENT, "Accept": "text/plain"},
            timeout=8.0,
            follow_redirects=True,
        )
        if response.status_code in {401, 403}:
            parser = RobotFileParser()
            parser.set_url(robots_url)
            parser.parse(["User-agent: *", "Disallow: /"])
        elif response.status_code >= 400:
            parser = None
        else:
            parser = RobotFileParser()
            parser.set_url(robots_url)
            parser.parse(response.text.splitlines())
    except httpx.HTTPError:
        # Unavailable robots.txt is treated as allow, which is the common convention.
        parser = None

    _robots_cache[origin] = (now + ROBOTS_TTL_SECONDS, parser)
    return parser is None or parser.can_fetch(USER_AGENT, url)
