import Link from "next/link";
import { Activity, Database, Radar } from "lucide-react";

export function SiteFooter() {
  return (
    <footer className="mt-16 border-t border-line bg-panel/40">
      <div className="mx-auto grid max-w-[1480px] gap-8 px-4 py-10 sm:px-6 md:grid-cols-[1.4fr_1fr_1fr] lg:px-8">
        <div>
          <div className="flex items-center gap-2 text-sm font-bold text-ink">
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-accent text-accent-ink">
              <Radar className="h-4 w-4" />
            </span>
            TrendScope
          </div>
          <p className="mt-3 max-w-sm text-sm leading-6 text-muted">
            Explore what the world is searching for. Built with transparent
            source attribution, explicit coverage limits, and demo-safe data.
          </p>
          <p className="mt-4 flex items-center gap-2 text-xs text-muted">
            <Database className="h-3.5 w-3.5" />
            Mock data is always labelled. Live providers are opt-in.
          </p>
        </div>

        <div>
          <p className="eyebrow">Product</p>
          <div className="mt-3 flex flex-col gap-2 text-sm text-muted">
            <Link className="hover:text-ink" href="/trends/world">Global trends</Link>
            <Link className="hover:text-ink" href="/trends/india">India</Link>
            <Link className="hover:text-ink" href="/trends/united-states">United States</Link>
            <Link className="hover:text-ink" href="/admin">Admin</Link>
          </div>
        </div>

        <div>
          <p className="eyebrow">Transparency</p>
          <div className="mt-3 flex flex-col gap-2 text-sm text-muted">
            <Link className="hover:text-ink" href="/methodology">Methodology</Link>
            <Link className="hover:text-ink" href="/methodology#sources">Data sources</Link>
            <Link className="hover:text-ink" href="/methodology#copyright">Copyright &amp; licensing</Link>
            <a
              className="inline-flex items-center gap-1.5 hover:text-ink"
              href="/api/health"
            >
              <Activity className="h-3.5 w-3.5" />
              System status
            </a>
          </div>
        </div>
      </div>
      <div className="border-t border-line">
        <div className="mx-auto flex max-w-[1480px] flex-col gap-2 px-4 py-4 text-xs text-muted sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
          <span>© {new Date().getFullYear()} TrendScope. Built as a production-quality MVP.</span>
          <span>
            No full article text is republished. Headlines, short summaries, and source links only.
          </span>
        </div>
      </div>
    </footer>
  );
}
