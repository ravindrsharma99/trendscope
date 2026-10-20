"use client";

import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis
} from "recharts";
import type { TooltipProps } from "recharts";
import type { CompareSeries } from "@/lib/compare";

export const COMPARE_COLORS = ["#a3e635", "#22d3ee", "#f59e0b", "#a78bfa"];

type ChartDatum = {
  label: string;
  fullLabel: string;
  [key: string]: string | number | null;
};

function buildData(series: CompareSeries[], period: string): ChartDatum[] {
  const maxLength = Math.max(...series.map((item) => item.points.length), 0);
  if (maxLength === 0) return [];
  const reference =
    series.find((item) => item.points.length === maxLength)?.points ?? [];

  return Array.from({ length: maxLength }, (_, index) => {
    const timestamp = reference[index]?.recordedAt;
    const date = timestamp ? new Date(timestamp) : new Date();
    const row: ChartDatum = {
      label:
        period === "4h" || period === "24h"
          ? new Intl.DateTimeFormat("en-US", {
              hour: "numeric",
              hour12: true
            }).format(date)
          : new Intl.DateTimeFormat("en-US", {
              month: "short",
              day: "numeric"
            }).format(date),
      fullLabel: new Intl.DateTimeFormat("en-US", {
        month: "short",
        day: "numeric",
        hour: "numeric",
        minute: "2-digit"
      }).format(date)
    };
    for (const item of series) {
      row[item.id] = item.points[index]?.interestValue ?? null;
    }
    return row;
  });
}

function CompareTooltip({ active, payload, label }: TooltipProps<number, string>) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-xl border border-line bg-panel px-3 py-2.5 text-xs shadow-xl">
      <p className="font-semibold text-ink">{label}</p>
      <div className="mt-1.5 space-y-1">
        {payload.map((item) => (
          <div
            key={String(item.dataKey)}
            className="flex items-center justify-between gap-4"
          >
            <span className="flex min-w-0 items-center gap-1.5 text-muted">
              <span
                className="h-1.5 w-1.5 rounded-full"
                style={{ background: item.color }}
              />
              <span className="max-w-[160px] truncate">{item.name}</span>
            </span>
            <span className="font-mono font-semibold tabular-nums text-ink">
              {item.value ?? "—"}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

export function CompareChart({
  series,
  period
}: {
  series: CompareSeries[];
  period: string;
}) {
  const data = buildData(series, period);
  if (data.length === 0) {
    return (
      <div className="flex h-64 flex-col items-center justify-center rounded-xl border border-dashed border-line bg-raised/20 px-6 text-center">
        <p className="text-sm font-medium text-ink">No shared timeline</p>
        <p className="mt-1 max-w-md text-xs leading-5 text-muted">
          These saved signals do not have historical snapshots in this window. The
          metric table below still shows what each source supplied.
        </p>
      </div>
    );
  }

  return (
    <div className="h-72 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data} margin={{ top: 10, right: 8, left: -24, bottom: 0 }}>
          <CartesianGrid stroke="rgb(var(--line))" strokeDasharray="3 4" vertical={false} />
          <XAxis
            dataKey="label"
            tickLine={false}
            axisLine={false}
            minTickGap={32}
            tick={{ fill: "rgb(var(--muted))", fontSize: 10 }}
          />
          <YAxis
            domain={[0, 100]}
            tickLine={false}
            axisLine={false}
            tick={{ fill: "rgb(var(--muted))", fontSize: 10 }}
            width={34}
          />
          <Tooltip content={<CompareTooltip />} cursor={{ stroke: "rgb(var(--line))" }} />
          {series.map((item, index) => (
            <Line
              key={item.id}
              type="monotone"
              dataKey={item.id}
              name={item.keyword}
              stroke={COMPARE_COLORS[index % COMPARE_COLORS.length]}
              strokeWidth={2}
              dot={false}
              activeDot={{ r: 4, strokeWidth: 2, stroke: "rgb(var(--panel))" }}
              connectNulls
              isAnimationActive={false}
            />
          ))}
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
