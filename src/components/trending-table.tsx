import Link from "next/link";
import {
  ArrowUpRight,
  Clock3,
  Flame,
  Newspaper
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { GrowthIndicator } from "@/components/ui/growth-indicator";
import { MiniSparkline } from "@/components/ui/mini-sparkline";
import { MomentumBadge } from "@/components/ui/momentum-badge";
import { WatchButton } from "@/components/watchlist/watch-button";
import type { TrendListItem } from "@/lib/trends";
import { cn, formatNumber, formatRelativeTime } from "@/lib/utils";

function rankClass(rank: number) {
  if (rank === 1) return "border-accent/40 bg-accent/15 text-ink";
  if (rank <= 3) return "border-accent/20 bg-accent/[0.06] text-ink";
  return "border-line bg-raised text-muted";
}

function InterestCell({ trend }: { trend: TrendListItem }) {
  if (trend.searchInterest === null) {
    return (
      <div>
        <span className="text-xs font-medium text-muted">
          {trend.sourceMetricLabel ?? "Not provided"}
        </span>
        <p
          className="mt-1 text-[10px] text-muted/80"
          title="This source publishes approximate traffic rather than a normalized 0–100 interest score."
        >
          Source metric only
        </p>
      </div>
    );
  }

  return (
    <div className="w-full max-w-[150px]">
      <div className="flex items-baseline justify-between gap-2">
        <span className="text-sm font-semibold tabular-nums text-ink">
          {formatNumber(trend.searchInterest)}
        </span>
        <span className="text-[10px] text-muted">/ 100</span>
      </div>
      <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-raised">
        <div
          className="h-full rounded-full bg-accent"
          style={{ width: `${Math.min(100, Math.max(0, trend.searchInterest))}%` }}
        />
      </div>
    </div>
  );
}

export function TrendingTable({ trends }: { trends: TrendListItem[] }) {
  return (
    <>
      <div className="hidden overflow-hidden rounded-2xl border border-line bg-panel/90 shadow-soft md:block">
        <table className="w-full border-collapse text-left">
          <thead>
            <tr className="border-b border-line bg-raised/50 text-[10px] uppercase tracking-[0.13em] text-muted">
              <th className="w-16 px-4 py-3 font-semibold">#</th>
              <th className="px-3 py-3 font-semibold">Trending topic</th>
              <th className="w-32 px-3 py-3 font-semibold">Interest</th>
              <th className="w-24 px-3 py-3 font-semibold">Change</th>
              <th className="w-28 px-3 py-3 font-semibold">24h signal</th>
              <th className="w-24 px-3 py-3 font-semibold">News</th>
              <th className="w-28 px-3 py-3 font-semibold">Updated</th>
              <th className="w-20 px-3 py-3" />
            </tr>
          </thead>
          <tbody>
            {trends.map((trend, index) => (
              <tr
                key={trend.id}
                className={cn(
                  "group border-b border-line/80 last:border-0 hover:bg-raised/50",
                  index === 0 && "bg-accent/[0.025]"
                )}
              >
                <td className="px-4 py-3.5 align-top">
                  <span
                    className={cn(
                      "inline-flex h-7 min-w-7 items-center justify-center rounded-lg border px-1.5 font-mono text-[11px] font-semibold",
                      rankClass(trend.rank)
                    )}
                  >
                    {trend.rank.toString().padStart(2, "0")}
                  </span>
                </td>
                <td className="px-3 py-3.5 align-top">
                  <div className="flex min-w-0 items-start gap-2">
                    {trend.rank <= 3 ? (
                      <Flame className="mt-0.5 h-3.5 w-3.5 shrink-0 text-accent" />
                    ) : null}
                    <div className="min-w-0">
                      <Link
                        href={`/trend/${trend.slug}`}
                        className="focus-ring line-clamp-1 rounded text-sm font-semibold text-ink decoration-accent decoration-2 underline-offset-4 hover:underline"
                      >
                        {trend.keyword}
                      </Link>
                      <div className="mt-1 flex flex-wrap items-center gap-1.5">
                        <Badge variant="outline">{trend.category}</Badge>
                        <MomentumBadge momentum={trend.momentum} />
                        {trend.isDemo ? <Badge variant="demo">Demo</Badge> : null}
                        <span className="text-[10px] text-muted">
                          {trend.sourceProviderName}
                        </span>
                      </div>
                    </div>
                  </div>
                </td>
                <td className="px-3 py-3.5 align-top">
                  <InterestCell trend={trend} />
                </td>
                <td className="px-3 py-3.5 align-top">
                  <GrowthIndicator value={trend.trendGrowth} />
                </td>
                <td className="px-3 py-3.5 align-middle">
                  <MiniSparkline points={trend.sparkline} />
                </td>
                <td className="px-3 py-3.5 align-top">
                  <span className="inline-flex items-center gap-1 text-xs text-muted">
                    <Newspaper className="h-3.5 w-3.5" />
                    {trend.articleCount}
                  </span>
                </td>
                <td className="px-3 py-3.5 align-top">
                  <span
                    className="inline-flex items-center gap-1 whitespace-nowrap text-[11px] text-muted"
                    title={new Date(trend.lastDetectedAt).toLocaleString()}
                  >
                    <Clock3 className="h-3 w-3" />
                    {formatRelativeTime(trend.lastDetectedAt)}
                  </span>
                </td>
                <td className="px-3 py-3.5 align-top">
                  <div className="flex items-center justify-end gap-1">
                    <WatchButton trend={trend} compact />
                    <Link
                      href={`/trend/${trend.slug}`}
                      className="focus-ring inline-flex rounded-lg p-1.5 text-muted opacity-0 transition-opacity hover:bg-raised hover:text-ink group-hover:opacity-100"
                      aria-label={`Open ${trend.keyword}`}
                    >
                      <ArrowUpRight className="h-4 w-4" />
                    </Link>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="grid gap-3 md:hidden">
        {trends.map((trend) => (
          <div
            key={trend.id}
            className="group relative rounded-2xl border border-line bg-panel shadow-soft transition-colors hover:border-muted/40"
          >
            <Link
              href={`/trend/${trend.slug}`}
              className="focus-ring block rounded-2xl p-4 pr-14"
            >
              <div className="flex items-start gap-3">
                <span
                  className={cn(
                    "inline-flex h-7 min-w-7 shrink-0 items-center justify-center rounded-lg border px-1.5 font-mono text-[11px] font-semibold",
                    rankClass(trend.rank)
                  )}
                >
                  {trend.rank.toString().padStart(2, "0")}
                </span>
                <div className="min-w-0 flex-1">
                  <h3 className="line-clamp-2 text-sm font-semibold text-ink">
                    {trend.keyword}
                  </h3>
                  <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                    <Badge variant="outline">{trend.category}</Badge>
                    <MomentumBadge momentum={trend.momentum} />
                    {trend.isDemo ? <Badge variant="demo">Demo</Badge> : null}
                  </div>
                </div>
              </div>

              <div className="mt-4 grid grid-cols-[1fr_auto] items-end gap-3">
                <div>
                  <div className="flex items-center gap-3 text-xs">
                    <span className="font-semibold text-ink">
                      {trend.searchInterest !== null
                        ? `${formatNumber(trend.searchInterest)} interest`
                        : trend.sourceMetricLabel ?? "Metric not provided"}
                    </span>
                    <GrowthIndicator value={trend.trendGrowth} />
                  </div>
                  <MiniSparkline points={trend.sparkline} className="mt-2 h-9" />
                </div>
                <div className="flex flex-col items-end gap-1.5 text-[10px] text-muted">
                  <span className="inline-flex items-center gap-1">
                    <Newspaper className="h-3 w-3" />
                    {trend.articleCount} articles
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Clock3 className="h-3 w-3" />
                    {formatRelativeTime(trend.lastDetectedAt)}
                  </span>
                </div>
              </div>
            </Link>
            <div className="absolute right-3 top-3 z-10">
              <WatchButton trend={trend} compact />
            </div>
          </div>
        ))}
      </div>
    </>
  );
}
