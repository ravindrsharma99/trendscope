import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

type BadgeVariant =
  | "default"
  | "outline"
  | "accent"
  | "demo"
  | "warning"
  | "positive"
  | "negative"
  | "muted";

const variants: Record<BadgeVariant, string> = {
  default: "bg-raised text-ink border-transparent",
  outline: "bg-transparent text-muted border-line",
  accent: "bg-accent/15 text-ink border-accent/30",
  demo: "bg-amber-400/15 text-amber-700 dark:text-amber-300 border-amber-400/30",
  warning: "bg-amber-500/10 text-amber-700 dark:text-amber-300 border-amber-500/25",
  positive: "bg-positive/10 text-positive border-positive/25",
  negative: "bg-negative/10 text-negative border-negative/25",
  muted: "bg-muted/10 text-muted border-transparent"
};

export function Badge({
  children,
  variant = "default",
  className
}: {
  children: ReactNode;
  variant?: BadgeVariant;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.08em]",
        variants[variant],
        className
      )}
    >
      {children}
    </span>
  );
}
