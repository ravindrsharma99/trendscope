"use client";

import { Download } from "lucide-react";
import type { TrendListItem } from "@/lib/trends";

function cell(value: string | number | null | undefined): string {
  const text = value === null || value === undefined ? "" : String(value);
  return `"${text.replace(/"/g, '""')}"`;
}

export function ExportTrendsButton({
  trends,
  locationName,
  period,
  className
}: {
  trends: TrendListItem[];
  locationName: string;
  period: string;
  className?: string;
}) {
  function download() {
    const headers = [
      "rank",
      "keyword",
      "category",
      "momentum",
      "location",
      "provider",
      "demo",
      "search_interest",
      "growth_percent",
      "articles",
      "first_detected",
      "last_detected",
      "url"
    ];
    const rows = trends.map((trend) => [
      trend.rank,
      trend.keyword,
      trend.category,
      trend.momentum.label,
      locationName,
      trend.sourceProviderName,
      trend.isDemo ? "yes" : "no",
      trend.searchInterest,
      trend.trendGrowth,
      trend.articleCount,
      trend.firstDetectedAt,
      trend.lastDetectedAt,
      new URL(`/trend/${trend.slug}`, window.location.origin).toString()
    ]);
    const csv = `\uFEFF${[headers, ...rows]
      .map((row) => row.map((value) => cell(value)).join(","))
      .join("\r\n")}`;
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    const safeLocation = locationName.toLowerCase().replace(/[^a-z0-9]+/g, "-");
    link.href = url;
    link.download = `trendscope-${safeLocation}-${period}-${new Date()
      .toISOString()
      .slice(0, 10)}.csv`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  }

  return (
    <button
      type="button"
      onClick={download}
      disabled={trends.length === 0}
      className={
        className ??
        "focus-ring inline-flex h-8 items-center gap-1.5 rounded-lg border border-line bg-panel px-2.5 text-[11px] font-medium text-muted transition-colors hover:border-accent/40 hover:text-ink disabled:cursor-not-allowed disabled:opacity-40"
      }
    >
      <Download className="h-3.5 w-3.5" />
      Export CSV
    </button>
  );
}
