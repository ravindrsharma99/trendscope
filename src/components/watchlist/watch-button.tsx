"use client";

import { Bookmark, BookmarkCheck } from "lucide-react";
import { useWatchlist } from "@/components/watchlist/use-watchlist";
import type { WatchableTrend } from "@/lib/watchlist";
import { cn } from "@/lib/utils";

export function WatchButton({
  trend,
  compact = false,
  showLabel = true,
  className
}: {
  trend: WatchableTrend;
  compact?: boolean;
  showLabel?: boolean;
  className?: string;
}) {
  const { isSaved, toggle, mounted } = useWatchlist();
  const saved = mounted && isSaved(trend.id);
  const Icon = saved ? BookmarkCheck : Bookmark;
  const label = saved ? "Saved" : "Save";

  return (
    <button
      type="button"
      onClick={(event) => {
        event.preventDefault();
        event.stopPropagation();
        toggle(trend);
      }}
      aria-pressed={saved}
      aria-label={saved ? `Remove ${trend.keyword} from watchlist` : `Save ${trend.keyword} to watchlist`}
      title={saved ? "Remove from watchlist" : "Save to watchlist"}
      className={cn(
        "focus-ring inline-flex items-center justify-center gap-1.5 rounded-lg border text-xs font-medium transition-colors",
        compact ? "h-8 w-8" : "h-9 px-3",
        saved
          ? "border-accent/40 bg-accent/15 text-ink"
          : "border-line bg-panel text-muted hover:border-accent/40 hover:text-ink",
        className
      )}
    >
      <Icon className={cn(compact ? "h-3.5 w-3.5" : "h-4 w-4", saved && "text-accent")} />
      {!compact && showLabel ? <span>{label}</span> : null}
    </button>
  );
}
