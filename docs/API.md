# TrendScope API

TrendScope exposes a small JSON API that powers the public dashboard and the admin
console. All public routes are rate-limited in memory, validate their inputs with Zod,
and return a consistent error shape.

Base URL in local development: `http://localhost:3010`.

> **Demo data note:** the default provider is the deterministic mock provider. Its trends,
> articles, growth values, and timelines are sample data and are labelled `isDemo: true`.
> Live sources are opt-in and their unsupported metrics are returned as `null`, never
> fabricated.

## Conventions

### Success shape

Most collection endpoints return a top-level `data` field plus optional `meta`:

```json
{
  "data": [],
  "meta": {}
}
```

### Error shape

Every handled error uses the same envelope:

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "One or more request parameters are invalid.",
    "details": {}
  }
}
```

Common status codes:

| Status | Meaning |
| --- | --- |
| `200` | Success |
| `202` | Admin job accepted |
| `401` | Admin session missing or invalid |
| `404` | Location, trend, article, provider, or parent location not found |
| `422` | Validation error, unsupported period, or unsafe extraction target |
| `429` | Rate limit exceeded (admin login is stricter) |
| `500` | Unhandled server error |

### Rate limiting

Public routes use `RATE_LIMIT_PER_MINUTE` (default `120`) per IP and path. Admin login is
limited to `8` attempts per IP per minute. Responses include `Retry-After` when limited.

### Caching

Read endpoints set `Cache-Control` with `s-maxage` and `stale-while-revalidate`. The
server also caches Prisma query results in memory for `TRENDS_CACHE_TTL_MS` (default
`30000`). Ingestion and admin mutations invalidate the relevant cache keys.

## Public endpoints

### `GET /api/health`

Checks the web process and database connectivity.

```bash
curl -s http://localhost:3010/api/health | jq
```

```json
{
  "status": "ok",
  "service": "trendscope-web",
  "database": "ok",
  "timestamp": "2026-10-19T15:40:00.000Z",
  "latencyMs": 3,
  "version": "0.1.0"
}
```

### `GET /api/providers`

Returns the active providers and the union of their supported periods and geographies.

```bash
curl -s http://localhost:3010/api/providers | jq
```

```json
{
  "data": [
    {
      "key": "mock",
      "name": "Demo dataset",
      "isMock": true,
      "enabled": true,
      "lastSuccessAt": "2026-10-19T15:39:08.607Z",
      "lastError": null,
      "periods": ["4h", "24h", "7d", "30d"],
      "geographies": ["WORLD", "COUNTRY", "STATE", "CITY"],
      "coverage": {
        "worldwide": true,
        "countries": "all seeded locations",
        "levels": ["WORLD", "COUNTRY", "STATE", "CITY"]
      },
      "homepageUrl": "https://example.com/trendscope-demo",
      "description": "Deterministic sample trends for product development..."
    }
  ],
  "meta": {
    "periods": ["4h", "24h", "7d", "30d"],
    "geographies": ["WORLD", "COUNTRY", "STATE", "CITY"],
    "worldwide": true,
    "countries": "all",
    "demoMode": true
  }
}
```

### `GET /api/locations`

Lists locations, optionally filtered by parent, type, or name. Use `parent` with a
hierarchical path such as `india/punjab`.

| Query parameter | Type | Default | Notes |
| --- | --- | --- | --- |
| `parentId` | string | — | Location ID |
| `parent` | string | — | Location path, e.g. `india` |
| `type` | enum | — | `WORLD`, `COUNTRY`, `STATE`, `CITY` |
| `search` | string | — | Case-insensitive name search |
| `limit` | number | `100` | Max `250` |

```bash
curl -s 'http://localhost:3010/api/locations?parent=india&type=STATE' | jq
```

```json
{
  "data": [
    {
      "id": "cmvff5lr0005vo2g...",
      "name": "Punjab",
      "slug": "punjab",
      "path": "india/punjab",
      "type": "STATE",
      "parentId": "cmvff5llg0003vo2g...",
      "countryCode": "IN",
      "timezone": "Asia/Kolkata",
      "isActive": true,
      "trendCount": 4,
      "supported": true
    }
  ],
  "meta": {
    "count": 1,
    "supportedLevels": ["WORLD", "COUNTRY", "STATE", "CITY"],
    "demoMode": true,
    "countries": "all"
  }
}
```

### `GET /api/categories`

Returns category counts for a location and time window.

| Query parameter | Type | Default |
| --- | --- | --- |
| `location` | string | `world` |
| `period` | enum | `24h` |

```bash
curl -s 'http://localhost:3010/api/categories?location=india&period=24h' | jq
```

```json
{
  "data": [
    { "name": "Health", "count": 1 },
    { "name": "Travel", "count": 1 }
  ],
  "meta": {
    "period": "24h",
    "totalCategories": 2,
    "totalTrends": 2
  }
}
```

### `GET /api/trends`

Returns a ranked, paginated list of trends for a location.

| Query parameter | Type | Default | Notes |
| --- | --- | --- | --- |
| `location` | string | `world` | Path or ID |
| `period` | enum | `24h` | `4h`, `24h`, `7d`, `30d` |
| `category` | string | — | Exact category name |
| `search` | string | — | Keyword or related-query match |
| `page` | number | `1` | Max `10000` |
| `limit` | number | `20` | Max `100` |

If the active provider does not support the requested period, the API returns
`422 PERIOD_NOT_SUPPORTED` with the supported periods in `details`.

```bash
curl -s 'http://localhost:3010/api/trends?location=india&period=24h&limit=2' | jq
```

```json
{
  "data": [
    {
      "id": "cmvff5pco01zpvo2gdy6v2dsh",
      "keyword": "Air quality advisory",
      "slug": "air-quality-advisory-india",
      "category": "Health",
      "rank": 1,
      "location": {
        "id": "cmvff5llg0003vo2ga084oycx",
        "name": "India",
        "slug": "india",
        "path": "india",
        "type": "COUNTRY",
        "countryCode": "IN",
        "timezone": "Asia/Kolkata",
        "isActive": true,
        "supported": true
      },
      "sourceProvider": "mock",
      "sourceProviderName": "Demo dataset",
      "sourceUrl": "https://example.com/trendscope-demo/trends/air-quality-advisory-india",
      "sourceMetricLabel": "Relative interest (demo)",
      "isDemo": true,
      "searchInterest": 74.6,
      "trendGrowth": -1,
      "momentum": {
        "key": "steady",
        "label": "Steady",
        "description": "Source-reported change is between -10% and 10%."
      },
      "relatedQueries": ["Air quality advisory news", "Air quality advisory India"],
      "articleCount": 4,
      "firstDetectedAt": "2026-09-28T12:36:31.015Z",
      "lastDetectedAt": "2026-10-19T12:36:31.015Z",
      "fetchedAt": "2026-10-19T15:38:35.542Z",
      "sparkline": [
        { "t": "2026-10-18T21:38:31.015Z", "v": 79.9 },
        { "t": "2026-10-19T15:38:31.015Z", "v": 79.8 }
      ]
    }
  ],
  "location": { "...": "same shape as a serialized location" },
  "breadcrumb": [],
  "pagination": {
    "page": 1,
    "limit": 2,
    "total": 2,
    "totalPages": 1,
    "hasNext": false,
    "hasPrev": false
  },
  "meta": {
    "period": "24h",
    "supportedPeriods": ["4h", "24h", "7d", "30d"],
    "categories": [{ "name": "Health", "count": 1 }],
    "coverage": { "...": "active provider coverage" },
    "generatedAt": "2026-10-19T15:40:00.000Z"
  }
}
```

### `GET /api/trends/:idOrSlug`

Returns one trend with its insight, cited sources, and related trends. The `:idOrSlug`
value accepts either the CUID or the URL slug (for example
`air-quality-advisory-india`).

```bash
curl -s http://localhost:3010/api/trends/air-quality-advisory-india | jq '.data.keyword'
```

```json
{
  "data": {
    "id": "cmvff5pco01zpvo2gdy6v2dsh",
    "keyword": "Air quality advisory",
    "insight": {
      "id": "cmvff...",
      "explanation": "Air quality advisory appears in the India demo feed under Health...",
      "whyTrending": "The demo dataset labels this topic as active in India...",
      "developments": ["Sample article: “Air quality advisory: what we know” (Sample Daily)."],
      "relatedKeywords": ["Air quality advisory news"],
      "sourceArticleIds": ["cmvff..."],
      "generatedAt": "2026-10-19T15:39:08.607Z",
      "provider": "demo-editorial",
      "model": null,
      "isAiGenerated": false,
      "isDemo": true,
      "sources": []
    },
    "articles": [],
    "sources": [{ "key": "mock", "name": "Demo dataset", "isMock": true }],
    "relatedTrends": []
  }
}
```

### `GET /api/trends/:idOrSlug/articles`

Returns visible, deduplicated article metadata for a trend, ordered by relevance.

```bash
curl -s http://localhost:3010/api/trends/air-quality-advisory-india/articles | jq
```

```json
{
  "data": [
    {
      "id": "cmvff...",
      "title": "Air quality advisory: what we know",
      "canonicalUrl": "https://example.com/trendscope-demo/...",
      "publisher": "Sample Daily",
      "author": null,
      "publishedAt": "2026-10-19T09:38:35.542Z",
      "summary": "Sample article metadata for the TrendScope demo dataset...",
      "fetchedAt": "2026-10-19T15:38:35.542Z",
      "sourceProvider": "mock",
      "isDemo": true,
      "relevanceScore": 1
    }
  ],
  "meta": { "count": 1 }
}
```

### `GET /api/trends/:idOrSlug/history`

Returns stored snapshots for a trend.

| Query parameter | Type | Default |
| --- | --- | --- |
| `period` | enum | `30d` |

```bash
curl -s 'http://localhost:3010/api/trends/air-quality-advisory-india/history?period=7d' | jq
```

```json
{
  "data": [
    { "recordedAt": "2026-10-13T15:38:31.015Z", "interestValue": 71.2 },
    { "recordedAt": "2026-10-13T21:38:31.015Z", "interestValue": 73.8 }
  ],
  "meta": {
    "period": "7d",
    "keyword": "Air quality advisory"
  }
}
```

### `GET /api/trends/compare`

Compares two to four trends on a source-backed timeline. The watchlist UI uses this
endpoint. Missing snapshots remain gaps; values are never interpolated.

| Query parameter | Type | Default | Notes |
| --- | --- | --- | --- |
| `ids` | string | — | Comma-separated trend CUIDs. Minimum 2, maximum 4 after de-duplication. |
| `period` | enum | `7d` | `4h`, `24h`, `7d`, `30d`; must be supported by the active provider. |

```bash
curl -s 'http://localhost:3010/api/trends/compare?ids=TREND_A,TREND_B&period=7d' | jq
```

```json
{
  "data": {
    "period": "7d",
    "series": [
      {
        "id": "cmvff...",
        "keyword": "Air quality advisory",
        "slug": "air-quality-advisory-india",
        "category": "Health",
        "location": { "name": "India", "path": "india", "type": "COUNTRY" },
        "provider": "Demo dataset",
        "isDemo": true,
        "searchInterest": 74.6,
        "trendGrowth": -1,
        "articleCount": 4,
        "momentum": {
          "key": "steady",
          "label": "Steady",
          "description": "Source-reported change is between -10% and 10%."
        },
        "points": [
          { "recordedAt": "2026-10-13T15:38:31.015Z", "interestValue": 71.2 },
          { "recordedAt": "2026-10-13T21:38:31.015Z", "interestValue": 73.8 }
        ]
      }
    ],
    "maxPoints": 60
  },
  "meta": {
    "count": 1,
    "generatedAt": "2026-10-19T15:40:00.000Z"
  }
}
```

Errors:

| Code | Status | Meaning |
| --- | --- | --- |
| `COMPARISON_TOO_SMALL` | `422` | Fewer than two unique trend IDs were supplied. |
| `COMPARISON_TOO_LARGE` | `422` | More than four unique trend IDs were supplied. |
| `PERIOD_NOT_SUPPORTED` | `422` | The active provider cannot supply the requested window. |
| `TREND_NOT_FOUND` | `404` | One or more trends no longer exist. |

## Admin endpoints

Admin routes use an HMAC-signed, HTTP-only cookie named `trendscope_admin`. Sign in
through `POST /api/admin/login`, then send the cookie on subsequent requests. In a
browser the cookie is stored automatically. With `curl`, use a cookie jar.

### `POST /api/admin/login`

```bash
curl -s -c /tmp/trendscope-cookies.txt \
  -H 'Content-Type: application/json' \
  -d '{"password":"trendscope-admin"}' \
  http://localhost:3010/api/admin/login | jq
```

```json
{ "data": { "authenticated": true } }
```

### `DELETE /api/admin/login`

Clears the admin session cookie.

```bash
curl -s -b /tmp/trendscope-cookies.txt -X DELETE \
  http://localhost:3010/api/admin/login | jq
```

### `GET /api/admin/status`

Returns the admin snapshot: providers, recent jobs, recent articles, locations, aggregate
stats, worker heartbeat, and system status keys. The payload is wrapped in a `data`
envelope for consistency with the console client.

```bash
curl -s -b /tmp/trendscope-cookies.txt \
  http://localhost:3010/api/admin/status | jq '.data.stats'
```

```json
{
  "data": {
    "providers": [],
    "jobs": [],
    "articles": [],
    "locations": [],
    "stats": {
      "articleCount": 283,
      "hiddenCount": 0,
      "trendCount": 88,
      "locationCount": 27,
      "lastSuccess": "2026-10-19T15:39:08.607Z"
    },
    "system": {},
    "generatedAt": "2026-10-19T15:40:00.000Z"
  }
}
```

### `POST /api/admin/jobs`

Queues a background job. If `ADMIN_JOB_INLINE=true`, the request runs it immediately and
returns the result (useful for local demos without a worker).

```bash
curl -s -b /tmp/trendscope-cookies.txt \
  -H 'Content-Type: application/json' \
  -d '{"type":"INGEST"}' \
  http://localhost:3010/api/admin/jobs | jq
```

```json
{
  "data": {
    "jobId": "cmvff...",
    "queued": true,
    "inline": false,
    "message": "Job queued. Start `npm run worker` to process background jobs."
  }
}
```

Valid job types: `INGEST`, `ARTICLES`, `SUMMARIZE`, `REFRESH_ARTICLES`.

### `POST /api/admin/sync`

Convenience endpoint that queues an `INGEST` job, optionally for one provider key.

```bash
curl -s -b /tmp/trendscope-cookies.txt \
  -H 'Content-Type: application/json' \
  -d '{"providerKey":"mock"}' \
  http://localhost:3010/api/admin/sync | jq
```

### `PATCH /api/admin/providers`

Enables or disables a provider. The operation does not bypass provider terms or limits.

```bash
curl -s -b /tmp/trendscope-cookies.txt -X PATCH \
  -H 'Content-Type: application/json' \
  -d '{"key":"google-trends-rss","enabled":false}' \
  http://localhost:3010/api/admin/providers | jq
```

### `PATCH /api/admin/articles/:id`

Hides or restores article metadata. Hiding updates the parent trend article counts and
invalidates public caches.

```bash
curl -s -b /tmp/trendscope-cookies.txt -X PATCH \
  -H 'Content-Type: application/json' \
  -d '{"isHidden":true}' \
  http://localhost:3010/api/admin/articles/ARTICLE_ID | jq
```

### `DELETE /api/admin/articles/:id`

Permanently deletes article metadata and its trend links.

```bash
curl -s -b /tmp/trendscope-cookies.txt -X DELETE \
  http://localhost:3010/api/admin/articles/ARTICLE_ID | jq
```

### `PATCH /api/admin/locations/:id`

Enables or disables a location in public coverage.

```bash
curl -s -b /tmp/trendscope-cookies.txt -X PATCH \
  -H 'Content-Type: application/json' \
  -d '{"isActive":false}' \
  http://localhost:3010/api/admin/locations/LOCATION_ID | jq
```

## Content service API

The optional Python service runs on `http://localhost:8020` (Docker Compose uses the
service name `content-extractor`). If `EXTRACTOR_API_KEY` is set, every request must
include the `X-API-Key` header.

### `GET /health`

```bash
curl -s http://localhost:8020/health | jq
```

### `POST /discover`

Discovers permitted news headlines for a topic, respecting robots rules, timeouts, and
response-size limits.

```bash
curl -s -H 'Content-Type: application/json' \
  -d '{"topic":"climate summit","geo":"US","limit":5,"extract":false}' \
  http://localhost:8020/discover | jq
```

### `POST /extract`

Extracts metadata for one article URL. Full text is only returned when
`ALLOW_FULL_TEXT_RETURN=true` **and** the caller asked for `include_text`.

```bash
curl -s -H 'Content-Type: application/json' \
  -d '{"url":"https://example.com/news/story","include_text":false}' \
  http://localhost:8020/extract | jq
```

The service rejects private-network targets, follows robots restrictions, and never
bypasses anti-bot controls.
