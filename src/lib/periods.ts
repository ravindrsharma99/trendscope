export const TREND_PERIODS = ["4h", "24h", "7d", "30d"] as const;

export type TrendPeriod = (typeof TREND_PERIODS)[number];

export const PERIOD_LABELS: Record<TrendPeriod, string> = {
  "4h": "Last 4 hours",
  "24h": "Last 24 hours",
  "7d": "Last 7 days",
  "30d": "Last 30 days"
};

export const PERIOD_SHORT_LABELS: Record<TrendPeriod, string> = {
  "4h": "4h",
  "24h": "24h",
  "7d": "7d",
  "30d": "30d"
};

export function periodToHours(period: TrendPeriod): number {
  switch (period) {
    case "4h":
      return 4;
    case "24h":
      return 24;
    case "7d":
      return 24 * 7;
    case "30d":
      return 24 * 30;
  }
}

export function periodCutoff(period: TrendPeriod, now = new Date()): Date {
  return new Date(now.getTime() - periodToHours(period) * 60 * 60 * 1000);
}

export function isTrendPeriod(value: string | null | undefined): value is TrendPeriod {
  return !!value && (TREND_PERIODS as readonly string[]).includes(value);
}
