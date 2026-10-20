import {
  CircleHelp,
  Minus,
  Sparkles,
  TrendingDown,
  TrendingUp,
  Zap
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import type { MomentumSignal, MomentumTone } from "@/lib/momentum";
import { cn } from "@/lib/utils";

const toneVariant: Record<
  MomentumTone,
  "positive" | "accent" | "muted" | "negative" | "warning" | "outline"
> = {
  breakout: "positive",
  rising: "accent",
  steady: "muted",
  cooling: "negative",
  new: "warning",
  unrated: "outline"
};

const toneIcon: Record<MomentumTone, typeof Zap> = {
  breakout: Zap,
  rising: TrendingUp,
  steady: Minus,
  cooling: TrendingDown,
  new: Sparkles,
  unrated: CircleHelp
};

export function MomentumBadge({
  momentum,
  className,
  showIcon = true
}: {
  momentum: MomentumSignal;
  className?: string;
  showIcon?: boolean;
}) {
  const Icon = toneIcon[momentum.key];
  return (
    <span title={momentum.description} className={cn("inline-flex", className)}>
      <Badge variant={toneVariant[momentum.key]}>
        {showIcon ? <Icon className="h-2.5 w-2.5" /> : null}
        {momentum.label}
      </Badge>
    </span>
  );
}
