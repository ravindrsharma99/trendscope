import Link from "next/link";
import { notFound } from "next/navigation";
import {
  Activity,
  ChevronRight,
  Clock3,
  Flame,
  Info,
  Newspaper,
  Radio,
  Tags
} from "lucide-react";
import { DashboardFilters } from "@/components/dashboard-filters";
import { CoverageCard } from "@/components/coverage-card";
import { ExportTrendsButton } from "@/components/export-trends-button";
import { Pagination } from "@/components/pagination";
import { RegionalPulseCard } from "@/components/regional-pulse-card";
import { SignalChart } from "@/components/charts/signal-chart";
import { TrendingTable } from "@/components/trending-table";
import { Badge } from "@/components/ui/badge";
import { DemoBanner } from "@/components/ui/demo-banner";
import { EmptyState } from "@/components/ui/empty-state";
import { MetricCard } from "@/components/ui/metric-card";
import { SectionHeading } from "@/components/ui/section-heading";
import {
  getActiveProviderState,
  resolveLocation
} from "@/lib/locations";
import {
  getDashboardSummary,
  getRegionalPulse,
  getTrends,
  normalizePeriod
} from "@/lib/trends";
import { PERIOD_LABELS, type TrendPeriod } from "@/lib/periods";
import { formatRelativeTime } from "@/lib/utils";

function one(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

export async function DashboardExplorer({
  locationPath,
  searchParams,
  basePath: basePathOverride
}: {
  locationPath: string;
  searchParams: Record<string, string | string[] | undefined>;
  basePath?: string;
}) {
  const location = await resolveLocation(locationPath);
  if (!location) notFound();

  const coverage = await getActiveProviderState();
  const requestedPeriod = one(searchParams.period);
  const period = normalizePeriod(requestedPeriod, coverage.periods);
  const category = one(searchParams.category) ?? null;
  const search = one(searchParams.search) ?? null;
  const parsedPage = Number(one(searchParams.page) ?? "1");
  const page = Number.isFinite(parsedPage) && parsedPage > 0 ? Math.floor(parsedPage) : 1;

  const result = await getTrends({
    locationPath: location.path,
    period,
    category,
    search,
    page,
    limit: 20
  });
  if (!result) notFound();

  const summary = await getDashboardSummary(result.location.id, period);
  const regionalPulse = await getRegionalPulse(result.location.id, period);
  const basePath =
    basePathOverride ?? (result.location.path === "world" ? "/trends/world" : `/trends/${result.location.path}`);
  const periodLabel = PERIOD_LABELS[period];
  const isWorld = result.location.path === "world";
  const territoryLabel =
    result.location.type === "COUNTRY"
      ? "country"
      : result.location.type === "STATE"
        ? "state"
        : result.location.type === "CITY"
          ? "city"
          : "world";

  return (
    <div className="mx-auto max-w-[1480px] px-4 pb-2 pt-6 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-center gap-1.5 text-xs text-muted">
        <Link
          href="/trends/world"
          className="focus-ring rounded px-1 py-0.5 hover:text-ink"
        >
          World
        </Link>
        {result.breadcrumb.slice(1).map((item) => (
          <span key={item.id} className="flex items-center gap-1.5">
            <ChevronRight className="h-3 w-3 text-muted/50" />
            <Link
              href={`/trends/${item.path}`}
              className={
                item.path === result.location.path
                  ? "rounded px-1 py-0.5 font-semibold text-ink"
                  : "focus-ring rounded px-1 py-0.5 hover:text-ink"
              }
            >
              {item.name}
            </Link>
          </span>
        ))}
        <span className="ml-auto hidden items-center gap-1.5 rounded-full border border-line bg-panel px-2.5 py-1 text-[10px] font-medium text-muted sm:flex">
          <Clock3 className="h-3 w-3" />
          {summary.lastFetchedAt
            ? `Fetched ${formatRelativeTime(summary.lastFetchedAt)}`
            : "Awaiting first fetch"}
          {result.location.timezone ? (
            <span className="text-muted/60">· {result.location.timezone}</span>
          ) : null}
        </span>
      </div>

      <section className="mt-5 grid gap-6 lg:grid-cols-[minmax(0,1fr)_430px] lg:items-end">
        <div>
          <p className="eyebrow flex items-center gap-2">
            <span className="inline-flex h-1.5 w-1.5 rounded-full bg-accent shadow-[0_0_10px_rgb(var(--accent))]" />
            {isWorld ? "Global pulse" : `${territoryLabel} pulse`} · {periodLabel}
          </p>
          <h1 className="mt-2 max-w-3xl text-3xl font-semibold leading-[1.08] tracking-[-0.035em] text-ink sm:text-4xl lg:text-[42px]">
            {isWorld ? (
              <>
                What the world is <span className="text-accent">searching for</span>
              </>
            ) : (
              <>
                Trending in <span className="text-accent">{result.location.name}</span>
              </>
            )}
          </h1>
          <p className="mt-3 max-w-2xl text-sm leading-6 text-muted">
            Ranked discovery across {coverage.providers.length} active source
            {coverage.providers.length === 1 ? "" : "s"}, with related coverage attached.
            Unsupported interest or growth values stay blank — never invented.
          </p>
        </div>

        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-2">
          <MetricCard
            label="Active topics"
            value={summary.totalTrends}
            hint={periodLabel.toLowerCase()}
            icon={<Flame className="h-3.5 w-3.5" />}
            accent
          />
          <MetricCard
            label="Related articles"
            value={summary.totalArticles}
            hint="Headlines & summaries"
            icon={<Newspaper className="h-3.5 w-3.5" />}
          />
          <MetricCard
            label="Categories"
            value={result.meta.categories.length}
            hint="In this window"
            icon={<Tags className="h-3.5 w-3.5" />}
          />
          <MetricCard
            label="Sources"
            value={summary.sources.length}
            hint={
              summary.lastDetectedAt
                ? `Updated ${formatRelativeTime(summary.lastDetectedAt)}`
                : "No signals yet"
            }
            icon={<Radio className="h-3.5 w-3.5" />}
          />
        </div>
      </section>

      <DemoBanner
        demoMode={coverage.demoMode}
        period={periodLabel}
        className="mt-5"
      />

      {requestedPeriod && requestedPeriod !== period ? (
        <div className="mt-3 flex items-start gap-2 rounded-xl border border-amber-400/25 bg-amber-400/[0.06] px-4 py-2.5 text-xs text-muted">
          <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-500" />
          The requested {requestedPeriod} window is not supported by the active provider.
          Showing {periodLabel.toLowerCase()} instead.
        </div>
      ) : null}

      <DashboardFilters
        current={result.location}
        breadcrumb={result.breadcrumb}
        period={period}
        category={category}
        search={search}
        supportedPeriods={coverage.periods}
        supportedLevels={coverage.geographies}
        categories={result.meta.categories}
        basePath={basePath}
        demoMode={coverage.demoMode}
      />

      <div className="mt-6 grid gap-6 xl:grid-cols-[minmax(0,1fr)_340px]">
        <section aria-labelledby="trending-heading">
          <SectionHeading
            eyebrow={category ? `Category · ${category}` : "Live ranking"}
            title={search ? `Results for “${search}”` : "Trending now"}
            subtitle={`${result.pagination.total} topic${
              result.pagination.total === 1 ? "" : "s"
            } detected in the ${periodLabel.toLowerCase()} window.`}
            action={
              <div className="flex flex-wrap items-center gap-2">
                <ExportTrendsButton
                  trends={result.data}
                  locationName={result.location.name}
                  period={period}
                />
                {coverage.demoMode ? <Badge variant="demo">Demo data</Badge> : null}
                <span className="hidden items-center gap-1 text-[10px] font-medium text-muted sm:inline-flex">
                  <Activity className="h-3 w-3" />
                  Ranked by source interest
                </span>
              </div>
            }
          />

          <div className="mt-3">
            {result.data.length > 0 ? (
              <TrendingTable trends={result.data} />
            ) : (
              <EmptyState
                title={search || category ? "No matching trends" : "No trends in this window"}
                description={
                  search || category
                    ? "Try a broader search, a different category, or a longer time window. The active source may not cover this topic right now."
                    : "This location has no detected topics for the selected source and time window. Try a different window or explore a parent region."
                }
                action={
                  <Link
                    href={basePath}
                    className="focus-ring inline-flex h-9 items-center rounded-lg bg-accent px-4 text-xs font-semibold text-accent-ink"
                  >
                    Clear filters
                  </Link>
                }
              />
            )}
          </div>

          <Pagination
            page={result.pagination.page}
            totalPages={result.pagination.totalPages}
            total={result.pagination.total}
            basePath={basePath}
            params={{
              period: period !== "24h" ? period : null,
              category,
              search
            }}
          />

          <p className="mt-1 flex items-start gap-1.5 px-1 text-[10px] leading-5 text-muted">
            <Info className="mt-0.5 h-3 w-3 shrink-0" />
            Time windows filter by each topic&apos;s last detection time in this MVP. Source
            coverage, freshness, and metric availability vary by provider.
          </p>
        </section>

        <aside className="space-y-4">
          <div className="card p-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="eyebrow">24-hour signal</p>
                <h2 className="mt-1 text-sm font-semibold text-ink">Top movers</h2>
                <p className="mt-0.5 text-[11px] text-muted">
                  Relative interest, when supplied
                </p>
              </div>
              {coverage.demoMode ? <Badge variant="demo">Demo</Badge> : null}
            </div>
            <div className="mt-3">
              <SignalChart trends={result.data} />
            </div>
          </div>

          <RegionalPulseCard items={regionalPulse} parentType={result.location.type} />

          <CoverageCard coverage={coverage} lastFetchedAt={summary.lastFetchedAt} />

          <div className="card-flat p-4">
            <p className="eyebrow">Reading the signal</p>
            <ul className="mt-2 space-y-2 text-[11px] leading-5 text-muted">
              <li className="flex gap-2">
                <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-accent" />
                Rankings favour source-reported relative interest, then recency.
              </li>
              <li className="flex gap-2">
                <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-accent" />
                A blank change value means the source does not provide growth.
              </li>
              <li className="flex gap-2">
                <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-accent" />
                Local rankings are only shown when the provider actually covers them.
              </li>
            </ul>
          </div>
        </aside>
      </div>
    </div>
  );
}
