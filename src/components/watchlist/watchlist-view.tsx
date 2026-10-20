"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import {
  ArrowUpRight,
  BarChart3,
  Bookmark,
  Check,
  Loader2,
  MapPin,
  Newspaper,
  Sparkles,
  Trash2,
  X
} from "lucide-react";
import { CompareChart, COMPARE_COLORS } from "@/components/watchlist/compare-chart";
import { useWatchlist } from "@/components/watchlist/use-watchlist";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty-state";
import { GrowthIndicator } from "@/components/ui/growth-indicator";
import { MomentumBadge } from "@/components/ui/momentum-badge";
import { Skeleton } from "@/components/ui/skeleton";
import type { ComparePayload } from "@/lib/compare";
import { PERIOD_LABELS, PERIOD_SHORT_LABELS, TREND_PERIODS, type TrendPeriod } from "@/lib/periods";
import { cn, formatNumber, formatRelativeTime } from "@/lib/utils";
import type { SavedTrend } from "@/lib/watchlist";

function locationHref(path: string) {
  return path === "world" ? "/trends/world" : `/trends/${path}`;
}

function Stat({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="rounded-lg border border-line bg-raised/35 px-3 py-2">
      <p className="text-[9px] font-semibold uppercase tracking-[0.12em] text-muted">
        {label}
      </p>
      <div className="mt-1 text-xs font-semibold text-ink">{children}</div>
    </div>
  );
}

function SavedCard({
  trend,
  index,
  selected,
  selectionFull,
  onToggleCompare,
  onRemove
}: {
  trend: SavedTrend;
  index: number;
  selected: boolean;
  selectionFull: boolean;
  onToggleCompare: () => void;
  onRemove: () => void;
}) {
  return (
    <article
      className={cn(
        "group card p-4 transition-colors",
        selected && "border-accent/45 bg-accent/[0.03]"
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-start gap-3">
          <button
            type="button"
            onClick={onToggleCompare}
            disabled={!selected && selectionFull}
            aria-pressed={selected}
            aria-label={
              selected
                ? `Remove ${trend.keyword} from comparison`
                : `Add ${trend.keyword} to comparison`
            }
            title={selectionFull && !selected ? "Compare up to four signals" : "Select for comparison"}
            className={cn(
              "focus-ring mt-0.5 inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border font-mono text-[10px] font-semibold transition-colors",
              selected
                ? "border-accent bg-accent text-accent-ink"
                : "border-line bg-panel text-muted hover:border-accent/50 hover:text-ink",
              !selected && selectionFull && "cursor-not-allowed opacity-35"
            )}
          >
            {selected ? <Check className="h-3.5 w-3.5" /> : String(index + 1).padStart(2, "0")}
          </button>
          <div className="min-w-0">
            <Link
              href={`/trend/${trend.slug}`}
              className="focus-ring line-clamp-2 rounded text-sm font-semibold text-ink decoration-accent decoration-2 underline-offset-4 hover:underline"
            >
              {trend.keyword}
            </Link>
            <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
              <Badge variant="outline">{trend.category}</Badge>
              <MomentumBadge momentum={trend.momentum} />
              {trend.isDemo ? <Badge variant="demo">Demo</Badge> : null}
            </div>
          </div>
        </div>
        <button
          type="button"
          onClick={onRemove}
          aria-label={`Remove ${trend.keyword} from watchlist`}
          title="Remove from watchlist"
          className="focus-ring shrink-0 rounded-lg p-1.5 text-muted opacity-60 transition-colors hover:bg-negative/10 hover:text-negative group-hover:opacity-100"
        >
          <Trash2 className="h-3.5 w-3.5" />
        </button>
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[11px] text-muted">
        <Link
          href={locationHref(trend.locationPath)}
          className="focus-ring inline-flex items-center gap-1 rounded hover:text-ink"
        >
          <MapPin className="h-3 w-3" />
          {trend.locationName}
        </Link>
        <span className="inline-flex items-center gap-1">
          <Newspaper className="h-3 w-3" />
          {trend.articleCount} article{trend.articleCount === 1 ? "" : "s"}
        </span>
        <span>Saved {formatRelativeTime(trend.savedAt)}</span>
      </div>

      <div className="mt-3 grid grid-cols-3 gap-2">
        <Stat label="Interest">
          {trend.searchInterest !== null ? `${formatNumber(trend.searchInterest)} / 100` : "—"}
        </Stat>
        <Stat label="Growth">
          <GrowthIndicator value={trend.trendGrowth} />
        </Stat>
        <Stat label="Source">
          <span className="line-clamp-1">{trend.isDemo ? "Demo dataset" : "Live provider"}</span>
        </Stat>
      </div>

      <Link
        href={`/trend/${trend.slug}`}
        className="focus-ring mt-3 inline-flex items-center gap-1 rounded text-[11px] font-semibold text-muted hover:text-accent"
      >
        Open signal
        <ArrowUpRight className="h-3 w-3" />
      </Link>
    </article>
  );
}

function ComparePanel({
  selected,
  period,
  setPeriod,
  payload,
  loading,
  error,
  onClear
}: {
  selected: string[];
  period: TrendPeriod;
  setPeriod: (period: TrendPeriod) => void;
  payload: ComparePayload["data"] | null;
  loading: boolean;
  error: string | null;
  onClear: () => void;
}) {
  return (
    <section id="compare" className="mt-8 scroll-mt-24">
      <div className="card overflow-hidden">
        <div className="flex flex-col gap-3 border-b border-line px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="eyebrow flex items-center gap-1.5">
              <BarChart3 className="h-3 w-3" />
              Side-by-side
            </p>
            <h2 className="mt-1 text-base font-semibold text-ink">Compare signals</h2>
            <p className="mt-0.5 text-[11px] text-muted">
              {selected.length} selected · {PERIOD_LABELS[period]} · source-reported
              interest only
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex rounded-lg border border-line bg-raised p-0.5">
              {TREND_PERIODS.map((item) => (
                <button
                  key={item}
                  type="button"
                  onClick={() => setPeriod(item)}
                  className={cn(
                    "focus-ring rounded-md px-2.5 py-1 text-[11px] font-semibold transition-colors",
                    item === period
                      ? "bg-accent text-accent-ink"
                      : "text-muted hover:text-ink"
                  )}
                >
                  {PERIOD_SHORT_LABELS[item]}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={onClear}
              className="focus-ring inline-flex h-8 items-center gap-1 rounded-lg border border-line bg-panel px-2.5 text-[11px] font-medium text-muted hover:text-ink"
            >
              <X className="h-3 w-3" />
              Clear selection
            </button>
          </div>
        </div>

        {selected.length < 2 ? (
          <div className="flex flex-col items-center justify-center px-6 py-14 text-center">
            <span className="flex h-11 w-11 items-center justify-center rounded-2xl border border-line bg-raised text-muted">
              <Sparkles className="h-5 w-5" />
            </span>
            <p className="mt-3 text-sm font-semibold text-ink">Choose two to four signals</p>
            <p className="mt-1 max-w-sm text-xs leading-5 text-muted">
              Select saved signals above to align their timelines, compare source
              metrics, and see momentum labels side by side.
            </p>
          </div>
        ) : loading ? (
          <div className="flex h-72 items-center justify-center gap-2 text-xs text-muted">
            <Loader2 className="h-4 w-4 animate-spin text-accent" />
            Aligning timelines…
          </div>
        ) : error ? (
          <div className="m-5 rounded-xl border border-negative/25 bg-negative/[0.06] px-4 py-3 text-xs text-muted">
            {error}
          </div>
        ) : payload ? (
          <div className="p-4 sm:p-5">
            <CompareChart series={payload.series} period={period} />
            <div className="mt-3 grid gap-2 sm:grid-cols-2">
              {payload.series.map((series, index) => (
                <div
                  key={series.id}
                  className="flex items-center justify-between gap-3 rounded-lg border border-line bg-raised/30 px-3 py-2 text-[11px]"
                >
                  <span className="flex min-w-0 items-center gap-2 text-muted">
                    <span
                      className="h-1.5 w-1.5 shrink-0 rounded-full"
                      style={{ background: COMPARE_COLORS[index % COMPARE_COLORS.length] }}
                    />
                    <Link
                      href={`/trend/${series.slug}`}
                      className="focus-ring truncate rounded font-medium text-ink hover:text-accent"
                    >
                      {series.keyword}
                    </Link>
                  </span>
                  <span className="shrink-0 font-mono text-ink">
                    {series.searchInterest !== null
                      ? series.searchInterest.toFixed(0)
                      : "—"}
                  </span>
                </div>
              ))}
            </div>

            <div className="mt-4 overflow-x-auto rounded-xl border border-line">
              <table className="w-full min-w-[680px] border-collapse text-left">
                <thead>
                  <tr className="border-b border-line bg-raised/50 text-[9px] uppercase tracking-[0.12em] text-muted">
                    <th className="px-3 py-2.5 font-semibold">Signal</th>
                    <th className="px-3 py-2.5 font-semibold">Location</th>
                    <th className="px-3 py-2.5 font-semibold">Interest</th>
                    <th className="px-3 py-2.5 font-semibold">Growth</th>
                    <th className="px-3 py-2.5 font-semibold">Momentum</th>
                    <th className="px-3 py-2.5 font-semibold">Articles</th>
                  </tr>
                </thead>
                <tbody>
                  {payload.series.map((series) => (
                    <tr key={series.id} className="border-b border-line/70 last:border-0">
                      <td className="px-3 py-2.5">
                        <Link
                          href={`/trend/${series.slug}`}
                          className="focus-ring rounded text-xs font-semibold text-ink hover:text-accent"
                        >
                          {series.keyword}
                        </Link>
                      </td>
                      <td className="px-3 py-2.5 text-xs text-muted">{series.location.name}</td>
                      <td className="px-3 py-2.5 font-mono text-xs text-ink">
                        {series.searchInterest !== null ? series.searchInterest.toFixed(1) : "—"}
                      </td>
                      <td className="px-3 py-2.5">
                        <GrowthIndicator value={series.trendGrowth} />
                      </td>
                      <td className="px-3 py-2.5">
                        <MomentumBadge momentum={series.momentum} />
                      </td>
                      <td className="px-3 py-2.5 text-xs text-muted">{series.articleCount}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="mt-2 flex items-center gap-1.5 text-[10px] text-muted">
              <Check className="h-3 w-3 text-positive" />
              Missing points are gaps, not estimated values. The table reflects only
              metadata supplied by the active provider.
            </p>
          </div>
        ) : null}
      </div>
    </section>
  );
}

export function WatchlistView() {
  const { items, mounted, remove, clear } = useWatchlist();
  const [selected, setSelected] = useState<string[]>([]);
  const [period, setPeriod] = useState<TrendPeriod>("7d");
  const [payload, setPayload] = useState<ComparePayload["data"] | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setSelected((current) => {
      const next = current.filter((id) => items.some((item) => item.id === id));
      return next.length === current.length ? current : next;
    });
  }, [items]);

  useEffect(() => {
    if (selected.length < 2) {
      setPayload(null);
      setError(null);
      setLoading(false);
      return;
    }

    const controller = new AbortController();
    let cancelled = false;
    setLoading(true);
    setError(null);

    fetch(
      `/api/trends/compare?ids=${selected.map(encodeURIComponent).join(",")}&period=${period}`,
      { signal: controller.signal }
    )
      .then(async (response) => {
        const body = (await response.json()) as ComparePayload & {
          error?: { message?: string };
        };
        if (!response.ok) {
          throw new Error(body.error?.message ?? "Unable to compare these signals.");
        }
        return body;
      })
      .then((body) => {
        if (!cancelled) setPayload(body.data);
      })
      .catch((reason: unknown) => {
        if (!cancelled && !(reason instanceof DOMException && reason.name === "AbortError")) {
          setError(reason instanceof Error ? reason.message : "Unable to compare these signals.");
          setPayload(null);
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
      controller.abort();
    };
  }, [selected, period]);

  const selectionFull = selected.length >= 4;
  const compareReady = selected.length >= 2;

  const summary = useMemo(() => {
    if (!payload) return null;
    const withInterest = payload.series.filter((item) => item.searchInterest !== null);
    if (withInterest.length === 0) return null;
    const top = withInterest.reduce((best, item) =>
      (item.searchInterest ?? 0) > (best.searchInterest ?? 0) ? item : best
    );
    return top;
  }, [payload]);

  function toggleCompare(id: string) {
    setSelected((current) => {
      if (current.includes(id)) return current.filter((item) => item !== id);
      if (current.length >= 4) return current;
      return [...current, id];
    });
  }

  function clearAll() {
    clear();
    setSelected([]);
  }

  if (!mounted) {
    return (
      <div className="mx-auto max-w-[1180px] px-4 py-8 sm:px-6 lg:px-8">
        <Skeleton className="h-5 w-40" />
        <Skeleton className="mt-3 h-10 w-2/3" />
        <div className="mt-6 grid gap-3 lg:grid-cols-2">
          <Skeleton className="h-48 w-full" />
          <Skeleton className="h-48 w-full" />
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-[1180px] px-4 pb-8 pt-6 sm:px-6 lg:px-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="eyebrow flex items-center gap-1.5">
            <Bookmark className="h-3 w-3" />
            Personal workspace
          </p>
          <h1 className="mt-2 max-w-3xl text-3xl font-semibold leading-[1.08] tracking-[-0.035em] text-ink sm:text-4xl">
            Saved <span className="text-accent">signals</span>
          </h1>
          <p className="mt-3 max-w-2xl text-sm leading-6 text-muted">
            A local watchlist for topics worth revisiting. Saved signals stay in this
            browser only — there is no account, server-side profile, or cross-device sync.
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <span className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-line bg-panel px-3 text-xs font-medium text-muted">
            <Bookmark className="h-3.5 w-3.5 text-accent" />
            {items.length} saved
          </span>
          {items.length > 0 ? (
            <button
              type="button"
              onClick={clearAll}
              className="focus-ring inline-flex h-9 items-center gap-1.5 rounded-lg border border-line bg-panel px-3 text-xs font-medium text-muted transition-colors hover:border-negative/40 hover:text-negative"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Clear all
            </button>
          ) : null}
        </div>
      </div>

      {items.length === 0 ? (
        <EmptyState
          className="mt-8"
          icon={<Bookmark className="h-5 w-5" />}
          title="No saved signals yet"
          description="Use the bookmark control on a trend row or detail page. Signals are stored locally so you can compare them without creating an account."
          action={
            <Link
              href="/trends/world"
              className="focus-ring inline-flex h-9 items-center rounded-lg bg-accent px-4 text-xs font-semibold text-accent-ink"
            >
              Explore trends
            </Link>
          }
        />
      ) : (
        <>
          {selected.length > 0 ? (
            <div className="sticky top-[72px] z-20 mt-5 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-accent/30 bg-panel/95 px-3 py-2 shadow-soft backdrop-blur-xl">
              <span className="inline-flex items-center gap-2 text-xs text-muted">
                <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-accent px-1 font-mono text-[10px] font-bold text-accent-ink">
                  {selected.length}
                </span>
                selected for comparison
                <span className="hidden text-muted/70 sm:inline">· up to four signals</span>
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setSelected([])}
                  className="focus-ring rounded-lg px-2 py-1 text-[11px] font-medium text-muted hover:text-ink"
                >
                  Clear
                </button>
                <button
                  type="button"
                  disabled={!compareReady}
                  onClick={() =>
                    document.getElementById("compare")?.scrollIntoView({ behavior: "smooth" })
                  }
                  className="focus-ring inline-flex h-8 items-center gap-1.5 rounded-lg bg-accent px-3 text-[11px] font-semibold text-accent-ink disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <BarChart3 className="h-3.5 w-3.5" />
                  {compareReady ? "Compare now" : "Select one more"}
                </button>
              </div>
            </div>
          ) : null}

          <div className="mt-5 flex items-center justify-between gap-3">
            <p className="text-xs text-muted">
              {selected.length > 0
                ? "Select another signal, or open the comparison panel."
                : "Tap a numbered control to build a comparison."}
            </p>
            <span className="hidden text-[10px] text-muted sm:inline">
              Stored only on this device
            </span>
          </div>

          <div className="mt-3 grid gap-3 lg:grid-cols-2">
            {items.map((trend, index) => (
              <SavedCard
                key={trend.id}
                trend={trend}
                index={index}
                selected={selected.includes(trend.id)}
                selectionFull={selectionFull}
                onToggleCompare={() => toggleCompare(trend.id)}
                onRemove={() => remove(trend.id)}
              />
            ))}
          </div>

          <ComparePanel
            selected={selected}
            period={period}
            setPeriod={setPeriod}
            payload={payload}
            loading={loading}
            error={error}
            onClear={() => setSelected([])}
          />

          {summary ? (
            <p className="mt-3 flex items-center gap-1.5 px-1 text-[10px] text-muted">
              <Sparkles className="h-3 w-3 text-accent" />
              Current comparison leader by source-reported interest:{" "}
              <span className="font-medium text-ink">{summary.keyword}</span>
            </p>
          ) : null}
        </>
      )}
    </div>
  );
}
