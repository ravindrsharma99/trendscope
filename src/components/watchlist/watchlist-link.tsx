"use client";

import Link from "next/link";
import { Bookmark } from "lucide-react";
import { useWatchlist } from "@/components/watchlist/use-watchlist";
import { cn } from "@/lib/utils";

export function WatchlistLink({ className }: { className?: string }) {
  const { items, mounted } = useWatchlist();
  const count = mounted ? items.length : 0;

  return (
    <Link
      href="/watchlist"
      title="Signals saved on this device"
      aria-label={`Watchlist${count ? `, ${count} saved` : ""}`}
      className={cn(
        "focus-ring inline-flex h-9 items-center gap-1.5 rounded-lg border border-line bg-panel px-2.5 text-xs font-medium text-muted transition-colors hover:border-accent/40 hover:text-ink",
        className
      )}
    >
      <Bookmark className={cn("h-3.5 w-3.5", count > 0 && "text-accent")} />
      <span className="hidden sm:inline">Watchlist</span>
      <span
        className={cn(
          "inline-flex h-4 min-w-4 items-center justify-center rounded-full px-1 text-[9px] font-bold tabular-nums",
          count > 0 ? "bg-accent text-accent-ink" : "bg-raised text-muted"
        )}
      >
        {count}
      </span>
    </Link>
  );
}
