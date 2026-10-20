import Link from "next/link";
import {
  Activity,
  ArrowUpRight,
  CheckCircle2,
  Clock3,
  Database,
  Globe2,
  Layers3,
  ShieldAlert
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import type { CoverageInfo } from "@/lib/locations";
import { formatRelativeTime } from "@/lib/utils";

export function CoverageCard({
  coverage,
  lastFetchedAt
}: {
  coverage: CoverageInfo;
  lastFetchedAt: string | null;
}) {
  return (
    <div className="card p-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="eyebrow">Coverage &amp; provenance</p>
          <h2 className="mt-1 text-sm font-semibold text-ink">What this page can show</h2>
        </div>
        <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-raised text-muted">
          <Database className="h-3.5 w-3.5" />
        </span>
      </div>

      <div className="mt-4 space-y-3">
        {coverage.providers.map((provider) => (
          <div key={provider.key} className="rounded-xl border border-line bg-raised/30 p-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-ink">{provider.name}</span>
              {provider.isMock ? (
                <Badge variant="demo">Demo</Badge>
              ) : (
                <Badge variant="positive">Live</Badge>
              )}
            </div>
            <p className="mt-1 line-clamp-2 text-[11px] leading-5 text-muted">
              {provider.description}
            </p>
            <div className="mt-2 flex items-center gap-2 text-[10px] text-muted">
              <CheckCircle2 className="h-3 w-3 text-positive" />
              {provider.lastSuccessAt
                ? `Last success ${formatRelativeTime(provider.lastSuccessAt)}`
                : "No successful fetch yet"}
            </div>
            {provider.lastError ? (
              <div className="mt-2 flex items-start gap-1.5 rounded-lg bg-negative/5 px-2 py-1.5 text-[10px] leading-4 text-negative">
                <ShieldAlert className="mt-0.5 h-3 w-3 shrink-0" />
                <span className="line-clamp-3">{provider.lastError}</span>
              </div>
            ) : null}
          </div>
        ))}
        {coverage.providers.length === 0 ? (
          <p className="rounded-lg border border-dashed border-line px-3 py-4 text-xs text-muted">
            No providers are enabled. Enable one from the admin area.
          </p>
        ) : null}
      </div>

      <dl className="mt-4 grid grid-cols-2 gap-2 text-[11px]">
        <div className="rounded-lg border border-line px-2.5 py-2">
          <dt className="flex items-center gap-1 text-muted">
            <Layers3 className="h-3 w-3" />
            Geography
          </dt>
          <dd className="mt-1 font-medium text-ink">
            {coverage.geographies
              .map((level) => level.charAt(0) + level.slice(1).toLowerCase())
              .join(" · ")}
          </dd>
        </div>
        <div className="rounded-lg border border-line px-2.5 py-2">
          <dt className="flex items-center gap-1 text-muted">
            <Clock3 className="h-3 w-3" />
            Last fetch
          </dt>
          <dd className="mt-1 font-medium text-ink">
            {lastFetchedAt ? formatRelativeTime(lastFetchedAt) : "Not yet"}
          </dd>
        </div>
      </dl>

      <div className="mt-3 flex flex-wrap items-center gap-2 text-[10px] text-muted">
        <span className="inline-flex items-center gap-1">
          <Globe2 className="h-3 w-3" />
          {coverage.worldwide ? "Worldwide supported" : "Country-level only"}
        </span>
        <span className="text-line">|</span>
        <span className="inline-flex items-center gap-1">
          <Activity className="h-3 w-3" />
          {coverage.periods.length} time windows
        </span>
      </div>

      <Link
        href="/methodology"
        className="focus-ring mt-3 inline-flex items-center gap-1 rounded text-[11px] font-semibold text-ink underline decoration-accent decoration-2 underline-offset-4"
      >
        Read data methodology
        <ArrowUpRight className="h-3 w-3" />
      </Link>
    </div>
  );
}
