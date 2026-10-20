import Link from "next/link";
import { FlaskConical, Info } from "lucide-react";
import { cn } from "@/lib/utils";

export function DemoBanner({
  demoMode,
  period,
  className
}: {
  demoMode: boolean;
  period?: string;
  className?: string;
}) {
  if (!demoMode) {
    return (
      <div
        className={cn(
          "flex items-start gap-3 rounded-xl border border-positive/25 bg-positive/[0.06] px-4 py-3 text-sm",
          className
        )}
      >
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-positive" />
        <p className="text-muted">
          <span className="font-semibold text-ink">Live source data.</span> Coverage and
          freshness vary by provider. Unsupported metrics are shown as “—”, not estimated.
        </p>
      </div>
    );
  }

  return (
    <div
      className={cn(
        "flex flex-col gap-2 rounded-xl border border-amber-400/30 bg-amber-400/[0.08] px-4 py-3 text-sm sm:flex-row sm:items-center sm:justify-between",
        className
      )}
    >
      <div className="flex items-start gap-3">
        <FlaskConical className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-300" />
        <p className="text-muted">
          <span className="font-semibold text-ink">Demo dataset.</span> These are
          deterministic sample trends, not real search data. Growth, interest, and local
          coverage are simulated for product evaluation.
          {period ? <span className="ml-1 text-xs">Window: {period}.</span> : null}
        </p>
      </div>
      <Link
        href="/methodology#demo"
        className="focus-ring shrink-0 self-start rounded text-xs font-semibold text-ink underline decoration-accent decoration-2 underline-offset-4 sm:self-center"
      >
        How demo data works
      </Link>
    </div>
  );
}
