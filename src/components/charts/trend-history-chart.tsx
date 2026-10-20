"use client";

import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis
} from "recharts";
import type { TooltipProps } from "recharts";

type Point = { recordedAt: string; interestValue: number };

function HistoryTooltip({ active, payload, label }: TooltipProps<number, string>) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-xl border border-line bg-panel px-3 py-2 text-xs shadow-xl">
      <p className="font-medium text-ink">{label}</p>
      <p className="mt-1 text-muted">
        Relative interest{" "}
        <span className="font-mono font-semibold text-ink">{payload[0].value}</span>
      </p>
    </div>
  );
}

export function TrendHistoryChart({
  points,
  period
}: {
  points: Point[];
  period: string;
}) {
  if (points.length < 2) {
    return (
      <div className="flex h-64 flex-col items-center justify-center rounded-xl border border-dashed border-line bg-raised/20 text-center">
        <p className="text-sm font-medium text-ink">No timeline provided</p>
        <p className="mt-1 max-w-sm px-6 text-xs leading-5 text-muted">
          This provider does not supply a historical interest series for the selected
          source. TrendScope shows the gap instead of estimating a curve.
        </p>
      </div>
    );
  }

  const data = points.map((point) => {
    const date = new Date(point.recordedAt);
    return {
      ...point,
      label:
        period === "4h" || period === "24h"
          ? new Intl.DateTimeFormat("en-US", { hour: "numeric", hour12: true }).format(date)
          : new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric" }).format(date),
      fullLabel: new Intl.DateTimeFormat("en-US", {
        month: "short",
        day: "numeric",
        hour: "numeric",
        minute: "2-digit"
      }).format(date)
    };
  });

  return (
    <div className="h-72 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 12, right: 8, left: -24, bottom: 0 }}>
          <defs>
            <linearGradient id="trend-area" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="rgb(var(--accent))" stopOpacity={0.32} />
              <stop offset="100%" stopColor="rgb(var(--accent))" stopOpacity={0.01} />
            </linearGradient>
          </defs>
          <CartesianGrid stroke="rgb(var(--line))" strokeDasharray="3 4" vertical={false} />
          <XAxis
            dataKey="label"
            tickLine={false}
            axisLine={false}
            minTickGap={36}
            tick={{ fill: "rgb(var(--muted))", fontSize: 10 }}
          />
          <YAxis
            domain={[0, 100]}
            tickLine={false}
            axisLine={false}
            tick={{ fill: "rgb(var(--muted))", fontSize: 10 }}
            width={34}
          />
          <Tooltip content={<HistoryTooltip />} cursor={{ stroke: "rgb(var(--line))" }} />
          <Area
            type="monotone"
            dataKey="interestValue"
            name="Interest"
            stroke="rgb(var(--accent))"
            strokeWidth={2}
            fill="url(#trend-area)"
            dot={false}
            activeDot={{ r: 4, strokeWidth: 2, stroke: "rgb(var(--panel))" }}
            isAnimationActive={false}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
