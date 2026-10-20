import { ArrowDownRight, ArrowUpRight, Minus } from "lucide-react";
import { formatGrowth } from "@/lib/utils";
import { cn } from "@/lib/utils";

export function GrowthIndicator({
  value,
  className,
  hideLabel = false
}: {
  value: number | null;
  className?: string;
  hideLabel?: boolean;
}) {
  if (value === null || value === undefined) {
    return (
      <span
        className={cn("text-xs text-muted/70", className)}
        title="Growth is not provided by this source. TrendScope does not estimate it."
      >
        —
      </span>
    );
  }

  const positive = value > 0;
  const negative = value < 0;
  const Icon = positive ? ArrowUpRight : negative ? ArrowDownRight : Minus;

  return (
    <span
      className={cn(
        "inline-flex items-center gap-0.5 text-xs font-semibold tabular-nums",
        positive && "text-positive",
        negative && "text-negative",
        !positive && !negative && "text-muted",
        className
      )}
      title={
        positive
          ? "Relative increase reported by the source"
          : negative
            ? "Relative decrease reported by the source"
            : "No change reported"
      }
    >
      <Icon className="h-3.5 w-3.5" />
      {!hideLabel ? formatGrowth(value) : null}
    </span>
  );
}
