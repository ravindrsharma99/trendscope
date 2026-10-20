from __future__ import annotations

import logging
import os
from datetime import datetime, timezone

import httpx
from fastapi import Depends, FastAPI, Header, HTTPException
from fastapi.responses import JSONResponse

from .discovery import discover_articles, feed_url
from .extractor import HAS_TRAFILATURA, fetch_and_extract
from .models import (
    DiscoverRequest,
    DiscoverResponse,
    ExtractRequest,
    ExtractResponse,
    HealthResponse,
)
from .security import RobotsDeniedError, UnsafeUrlError

logging.basicConfig(
    level=os.environ.get("LOG_LEVEL", "info").upper(),
    format="%(asctime)s %(levelname)s %(name)s %(message)s",
)
logger = logging.getLogger("trendscope.extractor")

APP_VERSION = "0.1.0"
app = FastAPI(
    title="TrendScope Content Service",
    version=APP_VERSION,
    description=(
        "Permitted news discovery and article metadata extraction. Checks robots.txt, "
        "blocks private-network targets, and does not return full text unless explicitly allowed."
    ),
)


def require_api_key(x_api_key: str | None = Header(default=None)) -> None:
    expected = os.environ.get("EXTRACTOR_API_KEY")
    if expected and x_api_key != expected:
        raise HTTPException(
            status_code=401,
            detail={"code": "UNAUTHORIZED", "message": "A valid X-API-Key is required."},
        )


@app.exception_handler(UnsafeUrlError)
async def unsafe_url_handler(_, exc: UnsafeUrlError):
    return JSONResponse(
        status_code=422,
        content={"error": {"code": "UNSAFE_URL", "message": str(exc)}},
    )


@app.exception_handler(RobotsDeniedError)
async def robots_handler(_, exc: RobotsDeniedError):
    return JSONResponse(
        status_code=403,
        content={"error": {"code": "ROBOTS_DENIED", "message": str(exc)}},
    )


@app.exception_handler(httpx.HTTPError)
async def http_error_handler(_, exc: httpx.HTTPError):
    logger.warning("upstream HTTP error: %s", exc)
    return JSONResponse(
        status_code=502,
        content={"error": {"code": "UPSTREAM_ERROR", "message": "The publisher or feed could not be reached."}},
    )


@app.get("/health", response_model=HealthResponse)
async def health() -> HealthResponse:
    return HealthResponse(
        status="ok",
        service="trendscope-content-service",
        version=APP_VERSION,
        trafilatura=HAS_TRAFILATURA,
        timestamp=datetime.now(timezone.utc),
    )


@app.post(
    "/discover",
    response_model=DiscoverResponse,
    dependencies=[Depends(require_api_key)],
)
async def discover(request: DiscoverRequest) -> DiscoverResponse:
    logger.info(
        "discover topic=%r geo=%s limit=%s extract=%s",
        request.topic,
        request.geo,
        request.limit,
        request.extract,
    )
    try:
        return await discover_articles(request)
    except (UnsafeUrlError, RobotsDeniedError):
        raise
    except Exception as exc:
        logger.exception("discovery failed for %s", request.topic)
        raise HTTPException(
            status_code=502,
            detail={"code": "DISCOVERY_FAILED", "message": str(exc)},
        ) from exc


@app.post(
    "/extract",
    response_model=ExtractResponse,
    dependencies=[Depends(require_api_key)],
)
async def extract(request: ExtractRequest) -> ExtractResponse:
    allow_text = os.environ.get("ALLOW_FULL_TEXT_RETURN", "false").lower() == "true"
    try:
        article, retained = await fetch_and_extract(
            request.url,
            include_text=request.include_text,
            allow_text_return=allow_text,
        )
        warnings: list[str] = []
        if request.include_text and not retained:
            warnings.append(
                "Text was extracted but omitted from the response because ALLOW_FULL_TEXT_RETURN is not true."
            )
        return ExtractResponse(
            article=article,
            warnings=warnings,
            robots_allowed=True,
            text_retained=retained,
        )
    except (UnsafeUrlError, RobotsDeniedError):
        raise
    except Exception as exc:
        logger.exception("extraction failed for %s", request.url)
        raise HTTPException(
            status_code=422,
            detail={"code": "EXTRACTION_FAILED", "message": str(exc)},
        ) from exc


@app.get("/")
async def root() -> dict[str, str]:
    return {
        "service": "TrendScope Content Service",
        "version": APP_VERSION,
        "docs": "/docs",
        "feed_example": feed_url("climate", "US"),
    }
