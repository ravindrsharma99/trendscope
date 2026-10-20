import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export function MetricCard({
  label,
  value,
  hint,
  icon,
  accent = false,
  className
}: {
  label: string;
  value: ReactNode;
  hint?: string;
  icon?: ReactNode;
  accent?: boolean;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "relative overflow-hidden rounded-xl border border-line bg-panel/80 px-4 py-3",
        accent && "border-accent/25 bg-accent/[0.06]",
        className
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[10px] font-semibold uppercase tracking-[0.15em] text-muted">
            {label}
          </p>
          <p className="mt-1.5 truncate text-xl font-semibold tracking-tight text-ink">
            {value}
          </p>
          {hint ? <p className="mt-0.5 truncate text-[11px] text-muted">{hint}</p> : null}
        </div>
        {icon ? (
          <span
            className={cn(
              "mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-raised text-muted",
              accent && "bg-accent/15 text-ink"
            )}
          >
            {icon}
          </span>
        ) : null}
      </div>
    </div>
  );
}
