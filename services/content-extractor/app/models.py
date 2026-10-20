from __future__ import annotations

from datetime import datetime
from typing import Literal

from pydantic import BaseModel, Field, field_validator


class DiscoverRequest(BaseModel):
    topic: str = Field(min_length=1, max_length=200)
    geo: str = Field(default="US", min_length=2, max_length=2)
    limit: int = Field(default=5, ge=1, le=20)
    extract: bool = False

    @field_validator("geo")
    @classmethod
    def uppercase_geo(cls, value: str) -> str:
        return value.upper()


class ExtractRequest(BaseModel):
    url: str = Field(min_length=8, max_length=2048)
    include_text: bool = False


class DiscoveredArticle(BaseModel):
    title: str
    url: str
    canonical_url: str
    publisher: str
    author: str | None = None
    published_at: datetime | None = None
    summary: str | None = None
    text: str | None = None
    content_hash: str | None = None
    language: str | None = None
    discovery_source: str = "rss"


class DiscoverResponse(BaseModel):
    articles: list[DiscoveredArticle]
    warnings: list[str] = Field(default_factory=list)
    source: str
    topic: str
    geo: str
    extracted: int = 0


class ExtractResponse(BaseModel):
    article: DiscoveredArticle
    warnings: list[str] = Field(default_factory=list)
    robots_allowed: bool = True
    text_retained: bool = False


class HealthResponse(BaseModel):
    status: Literal["ok"]
    service: str
    version: str
    trafilatura: bool
    timestamp: datetime
