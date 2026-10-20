import Link from "next/link";
import { Radar, ShieldCheck } from "lucide-react";
import { ThemeToggle } from "@/components/theme-toggle";
import { WatchlistLink } from "@/components/watchlist/watchlist-link";

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-40 border-b border-line bg-canvas/80 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-[1480px] items-center gap-4 px-4 sm:px-6 lg:px-8">
        <Link
          href="/trends/world"
          className="focus-ring group flex items-center gap-2.5 rounded-lg"
          aria-label="TrendScope home"
        >
          <span className="relative flex h-9 w-9 items-center justify-center rounded-xl bg-accent text-accent-ink shadow-glow">
            <Radar className="h-5 w-5" strokeWidth={2.3} />
            <span className="absolute right-1.5 top-1.5 h-1.5 w-1.5 rounded-full bg-accent-ink/70" />
          </span>
          <span className="leading-none">
            <span className="block text-[15px] font-bold tracking-tight text-ink">
              TrendScope
            </span>
            <span className="mt-1 hidden text-[10px] font-medium uppercase tracking-[0.16em] text-muted sm:block">
              Signal over noise
            </span>
          </span>
        </Link>

        <nav className="ml-4 hidden items-center gap-1 md:flex" aria-label="Primary">
          <Link
            href="/trends/world"
            className="focus-ring rounded-lg px-3 py-2 text-sm font-medium text-muted transition-colors hover:bg-raised hover:text-ink"
          >
            Explore
          </Link>
          <Link
            href="/methodology"
            className="focus-ring rounded-lg px-3 py-2 text-sm font-medium text-muted transition-colors hover:bg-raised hover:text-ink"
          >
            Methodology
          </Link>
          <Link
            href="/admin"
            className="focus-ring flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium text-muted transition-colors hover:bg-raised hover:text-ink"
          >
            <ShieldCheck className="h-3.5 w-3.5" />
            Admin
          </Link>
        </nav>

        <div className="ml-auto flex items-center gap-2">
          <WatchlistLink />
          <span className="hidden items-center gap-1.5 rounded-full border border-line bg-panel px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.12em] text-muted sm:inline-flex">
            <span className="h-1.5 w-1.5 animate-pulse-soft rounded-full bg-positive" />
            Demo-ready
          </span>
          <ThemeToggle />
        </div>
      </div>
    </header>
  );
}
