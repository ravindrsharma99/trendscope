"use client";

import { useEffect, useRef, useState } from "react";
import { CalendarClock, ChevronDown, Loader2, Search, SlidersHorizontal, X } from "lucide-react";
import { LocationSelector } from "@/components/location-selector";
import {
  PERIOD_SHORT_LABELS,
  TREND_PERIODS,
  type TrendPeriod
} from "@/lib/periods";
import type { SerializedLocation } from "@/lib/locations";
import { cn } from "@/lib/utils";

export function DashboardFilters({
  current,
  breadcrumb,
  period,
  category,
  search,
  supportedPeriods,
  supportedLevels,
  categories,
  basePath,
  demoMode
}: {
  current: SerializedLocation;
  breadcrumb: SerializedLocation[];
  period: TrendPeriod;
  category: string | null;
  search: string | null;
  supportedPeriods: TrendPeriod[];
  supportedLevels: string[];
  categories: { name: string; count: number }[];
  basePath: string;
  demoMode: boolean;
}) {
  const [isPending, setIsPending] = useState(false);
  const [term, setTerm] = useState(search ?? "");
  const lastPushedSearch = useRef(search ?? "");

  useEffect(() => {
    const next = search ?? "";
    // Ignore echoes of searches this bar pushed itself so in-progress typing is
    // never overwritten by the matching server render. External changes (back
    // button, related-search links) still sync the input.
    if (next === lastPushedSearch.current) return;
    lastPushedSearch.current = next;
    setTerm(next);
  }, [search]);

  function pushWith(next: {
    period?: TrendPeriod;
    category?: string | null;
    search?: string | null;
  }) {
    const params = new URLSearchParams();
    const nextPeriod = next.period ?? period;
    const nextCategory = next.category === undefined ? category : next.category;
    const nextSearch = next.search === undefined ? search : next.search;
    if (next.search !== undefined) {
      lastPushedSearch.current = nextSearch ?? "";
    }
    if (nextPeriod !== "24h") params.set("period", nextPeriod);
    if (nextCategory) params.set("category", nextCategory);
    if (nextSearch) params.set("search", nextSearch);
    const query = params.toString();
    const url = query ? `${basePath}?${query}` : basePath;
    setIsPending(true);
    // Filters change server-rendered data. A full navigation is deliberate: it
    // guarantees fresh RSC output and shareable URLs for every supported browser.
    window.location.assign(url);
  }

  useEffect(() => {
    const normalized = term.trim();
    if (normalized === (search ?? "")) return;
    const timer = setTimeout(() => {
      pushWith({ search: normalized || null });
    }, 450);
    return () => clearTimeout(timer);
    // pushWith intentionally reads the current filter values.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [term]);

  const hasFilters = Boolean(category || search || period !== "24h");

  return (
    <div className="card relative mt-6 overflow-hidden">
      {isPending ? (
        <div className="absolute inset-x-0 top-0 h-0.5 overflow-hidden bg-accent/20">
          <div className="h-full w-1/2 animate-pulse bg-accent" />
        </div>
      ) : null}

      <div className="grid gap-3 p-4 lg:grid-cols-[280px_minmax(220px,1fr)_190px]">
        <LocationSelector
          current={current}
          breadcrumb={breadcrumb}
          supportedLevels={supportedLevels}
        />

        <div className="input-shell relative flex h-10 items-center focus-within:border-accent/60">
          <Search className="pointer-events-none absolute left-3 h-4 w-4 text-muted" />
          <input
            value={term}
            onChange={(event) => setTerm(event.target.value)}
            placeholder="Search topics, e.g. snowfall, cricket, AI…"
            className="h-full w-full bg-transparent pl-9 pr-9 text-sm text-ink outline-none placeholder:text-muted/70"
            aria-label="Search trending topics"
          />
          {term ? (
            <button
              type="button"
              onClick={() => setTerm("")}
              className="absolute right-2 rounded p-1 text-muted hover:text-ink"
              aria-label="Clear search"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          ) : null}
        </div>

        <label className="relative">
          <span className="sr-only">Filter by category</span>
          <SlidersHorizontal className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
          <select
            value={category ?? ""}
            onChange={(event) => pushWith({ category: event.target.value || null })}
            className="input-shell h-10 w-full appearance-none pl-9 pr-8 text-sm outline-none"
          >
            <option value="">All categories</option>
            {categories.map((item) => (
              <option key={item.name} value={item.name}>
                {item.name} ({item.count})
              </option>
            ))}
          </select>
          <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted" />
        </label>
      </div>

      <div className="flex flex-col gap-3 border-t border-line bg-raised/35 px-4 py-2.5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2 overflow-x-auto">
          <CalendarClock className="h-3.5 w-3.5 shrink-0 text-muted" />
          <span className="shrink-0 text-[10px] font-semibold uppercase tracking-[0.14em] text-muted">
            Time window
          </span>
          <div className="flex rounded-lg border border-line bg-panel p-0.5">
            {TREND_PERIODS.map((item) => {
              const supported = supportedPeriods.includes(item);
              return (
                <button
                  key={item}
                  type="button"
                  disabled={!supported}
                  onClick={() => pushWith({ period: item })}
                  title={
                    supported
                      ? `Show trends detected in the ${PERIOD_SHORT_LABELS[item]} window`
                      : "The active data source does not provide this time window"
                  }
                  className={cn(
                    "focus-ring rounded-md px-2.5 py-1 text-[11px] font-semibold transition-colors",
                    item === period
                      ? "bg-accent text-accent-ink shadow-sm"
                      : supported
                        ? "text-muted hover:text-ink"
                        : "cursor-not-allowed text-muted/35 line-through"
                  )}
                >
                  {PERIOD_SHORT_LABELS[item]}
                </button>
              );
            })}
          </div>
          {isPending ? (
            <span className="flex items-center gap-1 text-[11px] text-muted">
              <Loader2 className="h-3 w-3 animate-spin" />
              Updating
            </span>
          ) : null}
        </div>

        <div className="flex items-center gap-3">
          <span className="text-[10px] font-medium text-muted">
            {demoMode ? "Simulated coverage" : "Source-supported coverage"} ·{" "}
            {supportedPeriods.length} window{supportedPeriods.length === 1 ? "" : "s"}
          </span>
          {hasFilters ? (
            <button
              type="button"
              onClick={() => {
                setTerm("");
                setIsPending(true);
                window.location.assign(basePath);
              }}
              className="focus-ring rounded text-[11px] font-semibold text-ink underline decoration-accent decoration-2 underline-offset-4"
            >
              Reset filters
            </button>
          ) : null}
        </div>
      </div>
    </div>
  );
}
