import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  Activity,
  ArrowLeft,
  ArrowUpRight,
  CalendarClock,
  ChevronRight,
  Clock3,
  ExternalLink,
  Eye,
  Flame,
  Layers3,
  MapPin,
  Newspaper,
  Radio,
  Search,
  Target,
  Zap
} from "lucide-react";
import { ArticleList, InsightPanel } from "@/components/insight-panel";
import { TrendHistoryChart } from "@/components/charts/trend-history-chart";
import { ShareButton } from "@/components/share-button";
import { Badge } from "@/components/ui/badge";
import { DemoBanner } from "@/components/ui/demo-banner";
import { GrowthIndicator } from "@/components/ui/growth-indicator";
import { MetricCard } from "@/components/ui/metric-card";
import { MiniSparkline } from "@/components/ui/mini-sparkline";
import { MomentumBadge } from "@/components/ui/momentum-badge";
import { WatchButton } from "@/components/watchlist/watch-button";
import { getActiveProviderState, getLocationBreadcrumb, resolveLocation } from "@/lib/locations";
import { getTrendDetail, getTrendHistory, normalizePeriod } from "@/lib/trends";
import { TREND_PERIODS, PERIOD_SHORT_LABELS, type TrendPeriod } from "@/lib/periods";
import {
  cn,
  formatDate,
  formatDateTime,
  formatNumber,
  formatRelativeTime
} from "@/lib/utils";

export const dynamic = "force-dynamic";

type PageProps = {
  params: Promise<{ slug: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

function one(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const detail = await getTrendDetail(decodeURIComponent(slug));
  if (!detail) return { title: "Trend not found" };
  return {
    title: `${detail.keyword} — trending in ${detail.location.name}`,
    description: `Source-backed context, timeline, and related coverage for ${detail.keyword} in ${detail.location.name}.`,
    alternates: { canonical: `/trend/${detail.slug}` }
  };
}

export default async function TrendDetailPage({ params, searchParams }: PageProps) {
  const { slug } = await params;
  const resolvedSearchParams = await searchParams;
  const detail = await getTrendDetail(decodeURIComponent(slug));
  if (!detail) notFound();

  const [coverage, location] = await Promise.all([
    getActiveProviderState(),
    resolveLocation(detail.location.path)
  ]);
  const requestedPeriod = one(resolvedSearchParams.period);
  const period = normalizePeriod(
    requestedPeriod && (TREND_PERIODS as readonly string[]).includes(requestedPeriod)
      ? requestedPeriod
      : "7d",
    coverage.periods
  );
  const [history, breadcrumb] = await Promise.all([
    getTrendHistory(detail.slug, period),
    location ? getLocationBreadcrumb(location) : Promise.resolve([])
  ]);

  const provider = coverage.providers.find((item) => item.key === detail.sourceProvider);
  const locationBasePath =
    detail.location.path === "world" ? "/trends/world" : `/trends/${detail.location.path}`;
  const relatedSearchBase = locationBasePath;

  const statCards = (
    <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">
      <MetricCard
        label="Search interest"
        value={
          detail.searchInterest !== null
            ? `${formatNumber(detail.searchInterest)} / 100`
            : detail.sourceMetricLabel ?? "—"
        }
        hint={
          detail.searchInterest !== null
            ? "Relative interest supplied by source"
            : "Source metric only; not normalized"
        }
        icon={<Activity className="h-3.5 w-3.5" />}
        accent
      />
      <MetricCard
        label="Growth"
        value={<GrowthIndicator value={detail.trendGrowth} />}
        hint={
          detail.trendGrowth === null
            ? "Not supplied by this source"
            : "Reported relative change"
        }
        icon={<Flame className="h-3.5 w-3.5" />}
      />
      <MetricCard
        label="Momentum"
        value={<MomentumBadge momentum={detail.momentum} />}
        hint={
          detail.momentum.key === "unrated"
            ? "No growth supplied — not inferred"
            : "Derived from source-reported growth"
        }
        icon={<Zap className="h-3.5 w-3.5" />}
      />
      <MetricCard
        label="Related articles"
        value={detail.articleCount}
        hint="Visible, deduplicated sources"
        icon={<Newspaper className="h-3.5 w-3.5" />}
      />
      <MetricCard
        label="First detected"
        value={formatDate(detail.firstDetectedAt)}
        hint={formatRelativeTime(detail.firstDetectedAt)}
        icon={<Eye className="h-3.5 w-3.5" />}
      />
      <MetricCard
        label="Last updated"
        value={formatRelativeTime(detail.lastDetectedAt)}
        hint={formatDateTime(detail.lastDetectedAt, { timeZone: detail.location.timezone ?? undefined })}
        icon={<Clock3 className="h-3.5 w-3.5" />}
        className="col-span-2 sm:col-span-1"
      />
    </div>
  );

  return (
    <div className="mx-auto max-w-[1360px] px-4 pb-2 pt-6 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-center gap-1.5 text-xs text-muted">
        <Link href="/trends/world" className="focus-ring rounded px-1 py-0.5 hover:text-ink">
          World
        </Link>
        {breadcrumb.slice(1).map((item) => (
          <span key={item.id} className="flex items-center gap-1.5">
            <ChevronRight className="h-3 w-3 text-muted/50" />
            <Link
              href={`/trends/${item.path}`}
              className="focus-ring rounded px-1 py-0.5 hover:text-ink"
            >
              {item.name}
            </Link>
          </span>
        ))}
        <ChevronRight className="h-3 w-3 text-muted/40" />
        <span className="rounded px-1 py-0.5 font-semibold text-ink">Trend</span>
      </div>

      <section className="mt-5 flex flex-col gap-6 lg:flex-row lg:items-start lg:justify-between">
        <div className="min-w-0 max-w-4xl">
          <div className="flex flex-wrap items-center gap-1.5">
            <Badge variant="outline">{detail.category}</Badge>
            <MomentumBadge momentum={detail.momentum} />
            {detail.isDemo ? <Badge variant="demo">Demo data</Badge> : <Badge variant="positive">Live source</Badge>}
            <span className="inline-flex items-center gap-1 rounded-full border border-line bg-panel px-2 py-0.5 text-[10px] font-medium text-muted">
              <Radio className="h-2.5 w-2.5" />
              {detail.sourceProviderName}
            </span>
          </div>

          <h1 className="mt-3 text-3xl font-semibold leading-[1.1] tracking-[-0.035em] text-ink sm:text-4xl lg:text-[44px]">
            {detail.keyword}
          </h1>

          <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-muted">
            <Link
              href={locationBasePath}
              className="focus-ring inline-flex items-center gap-1.5 rounded font-medium text-ink underline decoration-accent decoration-2 underline-offset-4"
            >
              <MapPin className="h-3.5 w-3.5" />
              {detail.location.path === "world" ? "Worldwide" : detail.location.name}
              <ArrowUpRight className="h-3 w-3" />
            </Link>
            <span className="inline-flex items-center gap-1.5">
              <CalendarClock className="h-3.5 w-3.5" />
              First detected {formatDateTime(detail.firstDetectedAt)}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Clock3 className="h-3.5 w-3.5" />
              Last updated {formatRelativeTime(detail.lastDetectedAt)}
            </span>
          </div>

          <div className="mt-4 flex items-center gap-3">
            <MiniSparkline points={detail.sparkline} className="h-8 w-32" />
            <span className="text-[10px] text-muted">30-day sample</span>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <WatchButton trend={detail} showLabel />
          <ShareButton title={detail.keyword} />
          <Link
            href={locationBasePath}
            className="focus-ring inline-flex h-9 items-center gap-1.5 rounded-lg border border-line bg-panel px-3 text-xs font-medium text-muted hover:text-ink"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to {detail.location.path === "world" ? "world" : detail.location.name}
          </Link>
        </div>
      </section>

      <DemoBanner demoMode={detail.isDemo} className="mt-5" />

      <div className="mt-4">{statCards}</div>

      <div className="mt-6 grid gap-6 xl:grid-cols-[minmax(0,1fr)_340px]">
        <main className="space-y-6">
          <section className="card overflow-hidden">
            <div className="flex flex-col gap-3 border-b border-line px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="eyebrow">Interest over time</p>
                <h2 className="mt-1 text-sm font-semibold text-ink">Trend timeline</h2>
                <p className="mt-0.5 text-[11px] text-muted">
                  Recorded snapshots from the {detail.sourceProviderName} provider.
                </p>
              </div>
              <div className="flex rounded-lg border border-line bg-raised p-0.5">
                {TREND_PERIODS.map((item) => {
                  const supported = coverage.periods.includes(item);
                  return supported ? (
                    <Link
                      key={item}
                      href={`/trend/${detail.slug}?period=${item}`}
                      className={cn(
                        "focus-ring rounded-md px-2.5 py-1 text-[11px] font-semibold transition-colors",
                        item === period
                          ? "bg-accent text-accent-ink"
                          : "text-muted hover:text-ink"
                      )}
                    >
                      {PERIOD_SHORT_LABELS[item]}
                    </Link>
                  ) : (
                    <span
                      key={item}
                      title="The active source does not provide this window"
                      className="cursor-not-allowed px-2.5 py-1 text-[11px] font-semibold text-muted/35 line-through"
                    >
                      {PERIOD_SHORT_LABELS[item]}
                    </span>
                  );
                })}
              </div>
            </div>
            <div className="px-3 pb-3 pt-5 sm:px-4">
              <TrendHistoryChart points={history?.data ?? []} period={period} />
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line px-5 py-3 text-[10px] text-muted">
              <span className="inline-flex items-center gap-1.5">
                <Layers3 className="h-3 w-3" />
                {history?.data.length ?? 0} snapshots · {PERIOD_SHORT_LABELS[period]} window
              </span>
              <span>
                {detail.isDemo
                  ? "Simulated timeline for evaluation only."
                  : "Not every source exposes a normalized time series."}
              </span>
            </div>
          </section>

          <InsightPanel insight={detail.insight} />

          <ArticleList articles={detail.articles} relatedQueries={detail.relatedQueries} />
        </main>

        <aside className="space-y-4">
          <div className="card p-4">
            <p className="eyebrow">Data provenance</p>
            <h2 className="mt-1 text-sm font-semibold text-ink">Where this signal comes from</h2>
            <dl className="mt-3 space-y-2.5 text-xs">
              <div className="flex items-start justify-between gap-3">
                <dt className="text-muted">Provider</dt>
                <dd className="text-right font-medium text-ink">{detail.sourceProviderName}</dd>
              </div>
              <div className="flex items-start justify-between gap-3">
                <dt className="text-muted">Geography</dt>
                <dd className="text-right font-medium text-ink">
                  {detail.location.type.toLowerCase()} · {detail.location.name}
                </dd>
              </div>
              <div className="flex items-start justify-between gap-3">
                <dt className="text-muted">Metric</dt>
                <dd className="text-right font-medium text-ink">
                  {detail.searchInterest !== null ? "Relative interest (0–100)" : detail.sourceMetricLabel ?? "Not supplied"}
                </dd>
              </div>
              <div className="flex items-start justify-between gap-3">
                <dt className="text-muted">Retrieved</dt>
                <dd className="text-right font-medium text-ink">{formatDateTime(detail.fetchedAt)}</dd>
              </div>
              <div className="flex items-start justify-between gap-3">
                <dt className="text-muted">Provider status</dt>
                <dd className="text-right">
                  {provider?.lastError ? (
                    <Badge variant="negative">Error</Badge>
                  ) : (
                    <Badge variant="positive">Healthy</Badge>
                  )}
                </dd>
              </div>
            </dl>

            <div className="mt-3 flex flex-col gap-2 border-t border-line pt-3">
              {detail.sourceUrl ? (
                <a
                  href={detail.sourceUrl}
                  target="_blank"
                  rel="noreferrer noopener"
                  className="focus-ring inline-flex items-center justify-between gap-2 rounded-lg border border-line bg-raised/40 px-3 py-2 text-xs font-medium text-ink hover:bg-raised"
                >
                  Open source record
                  <ExternalLink className="h-3.5 w-3.5 text-muted" />
                </a>
              ) : null}
              {provider?.homepageUrl ? (
                <a
                  href={provider.homepageUrl}
                  target="_blank"
                  rel="noreferrer noopener"
                  className="focus-ring inline-flex items-center justify-between gap-2 rounded-lg px-3 py-2 text-xs text-muted hover:bg-raised hover:text-ink"
                >
                  About this provider
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </a>
              ) : null}
            </div>
          </div>

          <div className="card p-4">
            <p className="eyebrow">Related searches</p>
            <h2 className="mt-1 text-sm font-semibold text-ink">What else people look for</h2>
            {detail.relatedQueries.length > 0 ? (
              <div className="mt-3 flex flex-wrap gap-1.5">
                {detail.relatedQueries.map((term) => (
                  <Link
                    key={term}
                    href={`${relatedSearchBase}?search=${encodeURIComponent(term)}`}
                    className="focus-ring inline-flex items-center gap-1 rounded-full border border-line bg-raised/50 px-2.5 py-1.5 text-[11px] text-muted transition-colors hover:border-accent/40 hover:text-ink"
                  >
                    <Search className="h-2.5 w-2.5" />
                    {term}
                  </Link>
                ))}
              </div>
            ) : (
              <p className="mt-2 text-xs leading-5 text-muted">
                Related search queries are not included in this source feed.
              </p>
            )}
          </div>

          {detail.relatedTrends.length > 0 ? (
            <div className="card p-4">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <p className="eyebrow">More in {detail.category}</p>
                  <h2 className="mt-1 text-sm font-semibold text-ink">Nearby signals</h2>
                </div>
                <Target className="h-4 w-4 text-muted" />
              </div>
              <div className="mt-3 divide-y divide-line">
                {detail.relatedTrends.map((trend) => (
                  <Link
                    key={trend.id}
                    href={`/trend/${trend.slug}`}
                    className="focus-ring group flex items-center justify-between gap-3 py-2.5"
                  >
                    <span className="min-w-0">
                      <span className="line-clamp-1 text-xs font-medium text-ink group-hover:text-accent">
                        {trend.keyword}
                      </span>
                      <span className="mt-0.5 flex items-center gap-2 text-[10px] text-muted">
                        <span>{trend.articleCount} articles</span>
                        <MomentumBadge momentum={trend.momentum} showIcon={false} />
                        {trend.isDemo ? <span>Demo</span> : null}
                      </span>
                    </span>
                    <span className="shrink-0 text-right">
                      <span className="block font-mono text-xs text-ink">
                        {trend.searchInterest !== null ? trend.searchInterest.toFixed(0) : "—"}
                      </span>
                      <GrowthIndicator value={trend.trendGrowth} />
                    </span>
                  </Link>
                ))}
              </div>
            </div>
          ) : null}

          <div className="card-flat p-4">
            <p className="eyebrow">Copyright &amp; attribution</p>
            <p className="mt-2 text-[11px] leading-5 text-muted">
              TrendScope displays headlines, short summaries, publisher attribution, and
              links. Full article text is not republished. Extraction and AI summaries
              only run where permitted.
            </p>
            <Link
              href="/methodology#copyright"
              className="focus-ring mt-2 inline-flex items-center gap-1 rounded text-[11px] font-semibold text-ink underline decoration-accent decoration-2 underline-offset-4"
            >
              Read the policy
              <ArrowUpRight className="h-3 w-3" />
            </Link>
          </div>
        </aside>
      </div>
    </div>
  );
}
