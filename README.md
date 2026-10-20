# TrendScope

**Explore what the world is searching for.** TrendScope is a production-quality MVP for
worldwide, country, state, and city trend discovery. It ranks topics, attaches related
news metadata, explains what is known with cited sources, and is explicit about what it
does *not* know.

The default dataset is a deterministic **demo provider** that is clearly labelled
throughout the UI and API. Live sources are opt-in, authorised, and never scraped from
private APIs or protected endpoints.

![TrendScope dashboard](docs/dashboard.png)

---

## Highlights

- **Hierarchical discovery** — `/trends/world`, `/trends/india`, `/trends/india/punjab`,
  `/trends/india/punjab/jalandhar`.
- **Transparent ranking** — every row carries provider, metric label, retrieval time, and
  a demo/live marker. Unsupported metrics stay `null`; they are never estimated.
- **Time windows** — `4h`, `24h`, `7d`, `30d`. Windows the active source cannot support
  are disabled rather than filled with guesses.
- **Trend detail pages** — timeline, insight card, source provenance, related searches,
  and integrated article metadata with links to the original publisher.
- **Local watchlist** — save signals from any table or detail page and reopen them at
  `/watchlist`. Saved signals live in this browser only; no account or server profile.
- **Side-by-side comparison** — align two to four saved signals on one timeline, compare
  source-reported interest, growth, momentum, and coverage, and switch time windows.
- **Momentum labels** — Breakout, Rising, Steady, Cooling, New, and Unrated are derived
  from source-reported growth. Missing growth is never estimated.
- **Regional spread** — see which child countries, states, or cities have detected topics
  in the current window, with an explicit coverage-gap note.
- **CSV export** — download the current ranked page with provider, metric, momentum,
  article count, detection times, and canonical URLs.
- **Category and keyword filters** with pagination, empty states, and responsive layout.
- **Admin operations console** — provider health, job history and errors, article
  moderation, geographic coverage controls, manual job queueing, worker heartbeat.
- **Background worker** — scheduled ingestion, article refresh, and optional AI
  summarisation with retries and exponential backoff.
- **Optional content service** — a FastAPI service that checks `robots.txt`, blocks
  private-network targets, discovers permitted RSS headlines, and extracts metadata.
- **Optional AI summaries** — source-grounded, cited, disabled by default, and constrained
  against inventing causes, statistics, or city-level claims.
- **Tests and docs** — TypeScript unit/integration tests, Python service tests, API
  reference, Docker Compose, and deployment guidance.

## Screens

| View | Route |
| --- | --- |
| Global dashboard | `/` or `/trends/world` |
| Country dashboard | `/trends/india` |
| State dashboard | `/trends/india/punjab` |
| City dashboard | `/trends/india/punjab/jalandhar` |
| Trend detail | `/trend/[topic-slug]` |
| Saved signals & comparison | `/watchlist` |
| Methodology | `/methodology` |
| Admin login | `/admin/login` |
| Admin console | `/admin` (protected) |

---

## Tech stack

| Layer | Technology |
| --- | --- |
| Web | Next.js 15 App Router, React 18, TypeScript |
| Styling | Tailwind CSS, Lucide React icons |
| Charts | Recharts |
| Database | PostgreSQL |
| ORM | Prisma |
| Validation | Zod |
| Background work | Node worker + `node-cron` |
| Content service | Python 3.12, FastAPI, httpx, BeautifulSoup, trafilatura |
| Tests | Vitest, pytest |
| Packaging | Docker, Docker Compose |

> This project pins Next.js `15.5.28` (App Router). It runs on Node 18.18+ and is
> developed on Node `18.20.7`; Docker uses Node 20.

---

## Architecture

```
                    ┌──────────────────────────┐
                    │  Browser (Next.js app)   │
                    │  Dashboard / detail /    │
                    │  methodology / admin     │
                    └────────────┬─────────────┘
                                 │
                    ┌────────────▼─────────────┐
                    │  Next.js route handlers   │
                    │  Zod validation, caching, │
                    │  rate limiting, errors    │
                    └────────────┬─────────────┘
                                 │ Prisma
                    ┌────────────▼─────────────┐
                    │       PostgreSQL          │
                    │ locations · trends ·      │
                    │ snapshots · articles ·    │
                    │ insights · jobs · status  │
                    └────────────▲─────────────┘
                                 │
        ┌────────────────────────┴────────────────────────┐
        │                                                 │
┌───────▼────────┐                              ┌─────────▼─────────┐
│  Worker         │  schedules + processes       │  Content service  │
│  node-cron      │  jobs, retries, heartbeat    │  FastAPI          │
│  providers      │                              │  robots + RSS +   │
│  AI summaries   │                              │  metadata extract │
└───────┬─────────┘                              └─────────┬─────────┘
        │                                                  │
┌───────▼──────────────────────────────────────────────────▼─────────┐
│ Authorised trend providers and permitted news feeds                 │
│ mock (demo) · Google Trends public RSS (opt-in) · licensed sources  │
└─────────────────────────────────────────────────────────────────────┘
```

### Request flow

1. A public page or API route resolves a location and the active provider coverage.
2. Trends are read from PostgreSQL, filtered by `lastDetectedAt`, category, and search.
3. A short-lived in-memory cache absorbs repeated reads.
4. The worker fetches providers on a schedule, upserts trends and snapshots, and links
   article metadata.
5. The content service is only called by the worker when explicitly enabled.

### Data model

| Model | Purpose |
| --- | --- |
| `Location` | Self-referencing world → country → state → city hierarchy |
| `Provider` | Registry row for each provider, its coverage, periods, and health |
| `Trend` | Current topic state, source metric, growth, related queries, article count |
| `TrendSnapshot` | Stored interest values over time for timelines and sparklines |
| `Article` | Deduplicated article metadata keyed by canonical URL and content hash |
| `TrendArticle` | Relevance-scored join between trends and articles |
| `TopicInsight` | Editorial or AI summary with cited `sourceArticleIds` |
| `IngestionJob` | Queue, status, attempts, stats, and errors for background work |
| `SystemStatus` | Worker heartbeat and seed metadata |

### Provider contract

Providers implement a small interface in `src/lib/providers/types.ts`:

```ts
interface TrendProvider {
  key: string;
  name: string;
  description: string;
  isMock: boolean;
  homepageUrl?: string;
  capabilities: {
    periods: readonly TrendPeriod[];
    geographies: readonly GeographicLevel[];
    notes: string;
  };
  fetchTrends(context: {
    locations: ProviderLocation[];
    now: Date;
  }): Promise<ProviderTrend[]>;
}
```

To add a source:

1. Implement `TrendProvider` in `src/lib/providers/`.
2. Register it in `src/lib/providers/registry.ts`.
3. Seed or upsert its `Provider` row with `enabled: false`.
4. Confirm you have permission to use the source and document its coverage in
   `capabilities.notes`.
5. Enable it from the admin console or with its environment flag.

---

## Demo vs live data

This distinction is central to the product, so it is repeated in the UI, API, and docs.

### Demo provider (default)

- Enabled by default with `MOCK_PROVIDER_ENABLED=true`.
- Produces deterministic sample topics, article metadata, growth values, and 30 days of
  synthetic snapshots.
- Supports every level (world, country, state, city) and every time window so the whole
  product can be evaluated offline.
- Every trend it creates is labelled **Demo** on cards, tables, detail pages, insights,
  and API responses (`isDemo: true`).
- Sample article URLs point to `example.com` and reproduce no publisher content.

### Google Trends public RSS (opt-in)

- Disabled by default. Enable with `GOOGLE_TRENDS_RSS_ENABLED=true`.
- Uses only the public **country-level** “Trending now” RSS feed.
- Supplies a current ranking, approximate traffic text, and news headline metadata.
- Does **not** supply normalized 0–100 interest history, growth percentages, states, or
  cities. Those fields remain `null`.
- Review Google’s terms before enabling it. TrendScope does not bypass anti-bot controls
  or scrape private APIs.

### Licensed news and search sources

Any live source must be authorised and documented. TrendScope is designed to attach a
provider key to every record so the origin is always visible. Do not mix demo and live
data in a production reporting view.

---

## Getting started (local)

### Prerequisites

- Node.js 18.18 or newer (18.20+ recommended)
- PostgreSQL 14 or newer, running locally
- Python 3.11+ (only for the optional content service)

### 1. Install dependencies

```bash
cd trendscope
npm install
```

`postinstall` runs `prisma generate`.

### 2. Create the databases

```bash
createdb trendscope
createdb trendscope_test
```

### 3. Configure the environment

```bash
cp .env.example .env
```

At minimum, set `DATABASE_URL`. If your PostgreSQL user has no password, use a URL like:

```dotenv
DATABASE_URL="postgresql://YOUR_USER@localhost:5432/trendscope?schema=public"
TEST_DATABASE_URL="postgresql://YOUR_USER@localhost:5432/trendscope_test?schema=public"
```

Set a real admin password and session secret:

```dotenv
ADMIN_PASSWORD="trendscope-admin"
ADMIN_SESSION_SECRET="replace-with-at-least-32-random-characters"
```

The full environment reference is in [`.env.example`](.env.example).

### 4. Apply the schema and seed demo data

```bash
npm run db:migrate
npm run db:seed
```

The seed creates 27 locations, 88 demo trends, sample articles, 30 days of snapshots,
demo insights, and an initial job record.

### 5. Run the web app

```bash
npm run dev
```

Open <http://localhost:3010>.

Port `3010` is used because it is the configured default for this project. Change it in
`package.json` (`dev`, `start`) if needed.

### 6. Run the worker (separate terminal)

```bash
npm run worker
```

The worker polls queued jobs every `WORKER_POLL_MS` and schedules:

| Job | Default schedule | Environment variable |
| --- | --- | --- |
| Trend ingestion | `*/30 * * * *` | `INGEST_CRON` |
| Article refresh | `15 */6 * * *` | `ARTICLE_REFRESH_CRON` |
| AI summaries | `45 */12 * * *` | `SUMMARY_CRON` |

Set `ADMIN_JOB_INLINE=true` to run admin-triggered jobs immediately without a worker.
This is convenient for local demos and should stay `false` in production.

### 7. Admin console

Open <http://localhost:3010/admin/login> and sign in with `ADMIN_PASSWORD`. Sessions are
HMAC-signed, HTTP-only cookies and expire after eight hours.

### 8. Optional content service

```bash
cd services/content-extractor
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
uvicorn app.main:app --host 127.0.0.1 --port 8020
```

Then set:

```dotenv
CONTENT_SERVICE_ENABLED="true"
CONTENT_SERVICE_URL="http://localhost:8020"
```

The service refuses to return full article text unless `ALLOW_FULL_TEXT_RETURN=true`, and
TrendScope only stores extracted text when `STORE_FULL_ARTICLE_TEXT=true` and you have the
licence to do so.

### 9. Optional AI summaries

```dotenv
AI_ENABLED="true"
AI_PROVIDER="openai-compatible"
AI_BASE_URL="https://api.openai.com/v1"
AI_MODEL="gpt-4o-mini"
AI_API_KEY="sk-..."
AI_MAX_ARTICLES="5"
```

The summariser uses only retrieved article metadata, cites article IDs, and is instructed
not to invent causes, statistics, or location claims. If the sources do not explain a
trend, the generated brief should say so.

---

## Environment reference

| Variable | Required | Default | Purpose |
| --- | --- | --- | --- |
| `DATABASE_URL` | Yes | — | PostgreSQL connection string |
| `TEST_DATABASE_URL` | Tests | — | Test database, must contain `trendscope_test` |
| `NEXT_PUBLIC_APP_URL` | No | `http://localhost:3010` | Canonical URL and metadata base |
| `ADMIN_PASSWORD` | Yes | — | Admin console password |
| `ADMIN_SESSION_SECRET` | Production | — | HMAC secret; required in production |
| `MOCK_PROVIDER_ENABLED` | No | `true` | Enables the demo provider |
| `GOOGLE_TRENDS_RSS_ENABLED` | No | `false` | Enables the public country RSS provider |
| `GOOGLE_TRENDS_GEOS` | No | `US,IN,GB,CA,AU,DE,FR,JP,BR` | Country codes for the RSS provider |
| `GOOGLE_TRENDS_RSS_BASE` | No | Google RSS URL | Override the RSS base URL |
| `CONTENT_SERVICE_ENABLED` | No | `false` | Enables article discovery through the Python service |
| `CONTENT_SERVICE_URL` | No | `http://localhost:8020` | Content service base URL |
| `NEWS_RSS_TEMPLATE` | No | Google News RSS search | Feed template for discovery |
| `STORE_FULL_ARTICLE_TEXT` | No | `false` | Persist permitted full text |
| `ALLOW_FULL_TEXT_RETURN` | No | `false` | Allow the content service to return full text |
| `EXTRACTOR_API_KEY` | No | — | Shared key for the content service |
| `AI_ENABLED` | No | `false` | Enables AI summaries |
| `AI_PROVIDER` | No | `openai-compatible` | Provider key |
| `AI_BASE_URL` | No | OpenAI | OpenAI-compatible base URL |
| `AI_MODEL` | No | `gpt-4o-mini` | Model name |
| `AI_API_KEY` | No | — | API key |
| `AI_MAX_ARTICLES` | No | `5` | Maximum sources per summary |
| `INGEST_CRON` | No | `*/30 * * * *` | Ingestion schedule |
| `ARTICLE_REFRESH_CRON` | No | `15 */6 * * *` | Article refresh schedule |
| `SUMMARY_CRON` | No | `45 */12 * * *` | AI summary schedule |
| `RUN_INGEST_ON_START` | No | `false` | Queue ingestion when the worker boots |
| `WORKER_POLL_MS` | No | `5000` | Worker poll interval |
| `ADMIN_JOB_INLINE` | No | `false` | Run admin jobs inline |
| `TRENDS_CACHE_TTL_MS` | No | `30000` | In-memory query cache TTL |
| `RATE_LIMIT_PER_MINUTE` | No | `120` | Public API limit per IP and path |
| `LOG_LEVEL` | No | `info` | Service log level |

---

## Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start the Next.js dev server on port 3010 |
| `npm run build` | Generate the Prisma client and build for production |
| `npm start` | Start the production server on port 3010 |
| `npm run lint` | Run Next.js lint |
| `npm run typecheck` | Run TypeScript without emitting |
| `npm test` | Reset the test database and run Vitest |
| `npm run test:watch` | Run Vitest in watch mode |
| `npm run db:generate` | Generate the Prisma client |
| `npm run db:migrate` | Create/apply development migrations |
| `npm run db:deploy` | Apply migrations in production |
| `npm run db:push` | Push the schema without a migration |
| `npm run db:seed` | Seed demo data |
| `npm run db:studio` | Open Prisma Studio |
| `npm run ingest` | Run one ingestion job from the CLI |
| `npm run summarize` | Run one AI summary job from the CLI |
| `npm run worker` | Start the scheduled background worker |
| `npm run test:extractor` | Run Python content service tests |

---

## API

The full reference with request parameters and response examples lives in
[`docs/API.md`](docs/API.md). A short version:

### Public

| Method | Route | Purpose |
| --- | --- | --- |
| `GET` | `/api/health` | Web and database health |
| `GET` | `/api/providers` | Active providers and coverage |
| `GET` | `/api/locations` | Hierarchical locations |
| `GET` | `/api/categories` | Category counts for a location and window |
| `GET` | `/api/trends` | Ranked, paginated trends |
| `GET` | `/api/trends/:idOrSlug` | Trend detail with insight and sources |
| `GET` | `/api/trends/:idOrSlug/articles` | Related article metadata |
| `GET` | `/api/trends/:idOrSlug/history` | Stored timeline snapshots |

### Admin

| Method | Route | Purpose |
| --- | --- | --- |
| `POST` | `/api/admin/login` | Sign in |
| `DELETE` | `/api/admin/login` | Sign out |
| `GET` | `/api/admin/status` | Operations snapshot |
| `POST` | `/api/admin/jobs` | Queue a job |
| `POST` | `/api/admin/sync` | Queue an ingestion job |
| `PATCH` | `/api/admin/providers` | Enable or disable a provider |
| `PATCH` | `/api/admin/articles/:id` | Hide or restore article metadata |
| `DELETE` | `/api/admin/articles/:id` | Delete article metadata |
| `PATCH` | `/api/admin/locations/:id` | Enable or disable a location |

Example:

```bash
curl -s 'http://localhost:3010/api/trends?location=india&period=24h&limit=5' | jq
```

---

## Testing

The integration suite uses a separate database and refuses to reset a database whose name
does not contain `trendscope_test`.

```bash
createdb trendscope_test
npm test
```

The suite resets the test database, seeds a small fixture, and covers:

- Pagination, ranking, search, and category filtering.
- Period validation and unsupported-window errors.
- Location hierarchy and coverage metadata.
- Trend detail, insight sources, history, and articles.
- Two-to-four-signal comparison API, source-backed series, and momentum labels.
- Watchlist add/remove helpers and local-storage shape.
- Mock provider determinism.
- Google Trends RSS parsing without fabricated metrics.

Python service tests:

```bash
npm run test:extractor
```

or directly:

```bash
cd services/content-extractor
.venv/bin/python -m pytest -q
```

Type checking and production build:

```bash
npm run typecheck
npm run build
```

---

## Docker Compose

Compose starts PostgreSQL, a migration step, the demo seed, the web app, the worker, and
the optional content service.

```bash
docker compose up --build
```

Open <http://localhost:3010>.

| Service | Port | Notes |
| --- | --- | --- |
| `web` | `3010` | Next.js production server |
| `worker` | — | Scheduled ingestion and jobs |
| `postgres` | `5433` → `5432` | Data stored in the `trendscope-postgres` volume |
| `content-extractor` | `8020` | Optional metadata service |
| `migrate` | — | One-shot `prisma migrate deploy` |
| `seed` | — | One-shot demo seed |

The default Compose environment uses the demo provider and keeps live providers and AI
disabled. Change the environment values in `docker-compose.yml` to enable live sources.

> **Production note:** the `seed` service is for local evaluation. Remove it, or run it
> once with a controlled script, before pointing the stack at a production database.
> Re-running the seed refreshes demo timestamps and may add new snapshots.

Reset the demo database:

```bash
docker compose down -v
docker compose up --build
```

Stop the stack:

```bash
docker compose down
```

---

## Deployment

TrendScope is a long-running Node process with a separate worker, so a container platform
or a Node host with a managed PostgreSQL database is a better fit than a purely static or
serverless deployment.

### Recommended topology

- **Web** — one or more Node instances running `npm run build` then `npm start`.
- **Worker** — exactly one worker process running `npm run worker`.
- **Database** — managed PostgreSQL with automated backups.
- **Content service** — deploy only if you have licensed or permitted news sources.
- **Reverse proxy** — terminate TLS and forward `X-Forwarded-For` so rate limiting sees
  real client IPs.

### Production checklist

1. Run with `NODE_ENV=production` (Next.js sets this automatically for `npm start`; do not put it in `.env`).
2. Set a strong `ADMIN_PASSWORD` and `ADMIN_SESSION_SECRET`.
3. Set `NEXT_PUBLIC_APP_URL` to the public HTTPS URL.
4. Run `npm run db:deploy` before starting the web process.
5. Keep `MOCK_PROVIDER_ENABLED=false` in production reporting.
6. Enable only sources you are authorised to use.
7. Keep `STORE_FULL_ARTICLE_TEXT=false` unless you have a licence.
8. Set `ADMIN_JOB_INLINE=false` and run the worker separately.
9. Put the web app behind HTTPS; the admin cookie becomes `Secure` in production.
10. Monitor `/api/health` and the admin worker heartbeat.
11. Run `npm audit --omit=dev` and review the remaining transitive advisories before production.

### Scaling notes

- Query caching and rate limiting are in-memory. With multiple web instances, move them to
  Redis or another shared store, or accept per-instance limits.
- The worker is intentionally single-instance in this MVP. Use a database lock or queue
  before running multiple workers.
- Snapshot tables grow with ingestion frequency. Add a retention policy for long-running
  deployments.

---

## Security and data ethics

- **Authorised sources only.** The Google Trends RSS provider uses a public country feed.
  TrendScope does not scrape private APIs, log in as a user, or bypass anti-bot controls.
- **Robots and rate limits.** The content service checks `robots.txt`, applies timeouts and
  response-size limits, blocks private-network targets, and rate-limits publisher access.
- **Copyright.** The product stores and displays headlines, short factual summaries,
  publisher attribution, dates, and source links. Full article text is opt-in and gated
  behind explicit configuration and licensing.
- **AI guardrails.** Summaries are grounded in retrieved metadata, cite source article IDs,
  and are instructed to state uncertainty instead of inventing causes or city claims.
- **Admin protection.** Admin routes require a signed, HTTP-only, same-site cookie.
  Passwords and secrets come from environment variables, and login attempts are limited.
- **Validation and errors.** Public and admin inputs are validated with Zod. Errors use a
  consistent envelope and never leak stack traces to clients.
- **No fabricated geography.** State and city pages appear only when a provider reports
  that level. The UI disables unsupported drill-downs instead of inventing data.

---

## Project layout

```
trendscope/
├── docs/
│   ├── API.md                     # API reference
│   └── dashboard.png              # Product screenshot
├── prisma/
│   ├── schema.prisma              # Data model
│   ├── migrations/                # SQL migrations
│   └── seed.ts                    # Demo seed
├── scripts/
│   ├── worker.ts                  # Scheduled worker
│   ├── run-ingest.ts              # One-off ingestion CLI
│   └── run-summarize.ts           # One-off AI CLI
├── services/
│   └── content-extractor/         # FastAPI discovery/extraction service
├── src/
│   ├── app/                       # Pages, layouts, and route handlers
│   ├── components/                # Dashboard, charts, admin, UI primitives
│   └── lib/                       # Data, providers, jobs, auth, AI, cache
├── tests/                         # Vitest provider and API tests
├── Dockerfile
├── docker-compose.yml
└── .env.example
```

---

## Verification

Run locally on Node `18.20.7` with PostgreSQL:

- `npm run typecheck` — passes.
- `npm test` — 21 Vitest tests pass (providers, public APIs, comparison API, momentum,
  watchlist helpers, admin status envelope).
- `npm run test:extractor` — 11 pytest tests pass.
- `npm run build` — Next.js `15.5.28` production build succeeds.
- Production browser smoke test — dashboard, country/state/city drill-down, trend
  detail, search, time-window filter, watchlist save/compare, CSV export, admin sign-in,
  provider health, and console-error checks all pass.
- `npm audit --omit=dev` — 0 critical, 0 high; 3 moderate transitive advisories
  (`fast-xml-parser`, `node-cron`, `uuid`) are reviewed but not exploitable in the
  current usage. Re-check before each deployment.
- Docker Compose could not be executed in the development environment because Docker
  was unavailable. The Compose file was parsed and its merged configuration validated;
  the web, worker, migration, seed, PostgreSQL, and content-service services are defined.

---

## Known limitations

- Time windows filter by each trend's last detection time. A source that only exposes a
  current feed may have no data in an older window; unsupported windows are disabled.
- Google Trends RSS does not provide normalized interest history or growth, so those
  fields are `null` for that provider.
- The demo dataset is deterministic sample data. It is useful for evaluating the product
  and useless as evidence about the real world.
- Query caching and rate limiting are process-local, as noted above.
- The worker is single-instance in this MVP.
- City and state coverage depends entirely on the provider. No geography is inferred.

## Licence and attribution

This repository is an MVP reference implementation. Before deploying it, review and
comply with the terms, licensing, and attribution requirements of every source you
enable. The demo provider exists so the product can be evaluated without using any
third-party data.
