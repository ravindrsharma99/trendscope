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
import type { TrendListItem } from "@/lib/trends";

const COLORS = ["#a3e635", "#22d3ee", "#f59e0b", "#a78bfa", "#fb7185"];

type ChartDatum = {
  label: string;
  fullLabel: string;
  [key: string]: string | number | null;
};

function buildData(trends: TrendListItem[]): ChartDatum[] {
  const maxLength = Math.max(...trends.map((trend) => trend.sparkline.length), 0);
  if (maxLength === 0) return [];
  const reference = trends.find((trend) => trend.sparkline.length === maxLength)?.sparkline ?? [];

  return Array.from({ length: maxLength }, (_, index) => {
    const timestamp = reference[index]?.t;
    const date = timestamp ? new Date(timestamp) : new Date();
    const row: ChartDatum = {
      label: new Intl.DateTimeFormat("en-US", {
        hour: "numeric",
        hour12: true
      }).format(date),
      fullLabel: new Intl.DateTimeFormat("en-US", {
        month: "short",
        day: "numeric",
        hour: "numeric",
        minute: "2-digit"
      }).format(date)
    };
    for (const trend of trends) {
      const point = trend.sparkline[index];
      row[trend.id] = point?.v ?? null;
    }
    return row;
  });
}

function ChartTooltip({ active, payload, label }: TooltipProps<number, string>) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-xl border border-line bg-panel px-3 py-2.5 text-xs shadow-xl">
      <p className="font-semibold text-ink">{label}</p>
      <div className="mt-1.5 space-y-1">
        {payload.map((item) => (
          <div key={String(item.dataKey)} className="flex items-center justify-between gap-4">
            <span className="flex min-w-0 items-center gap-1.5 text-muted">
              <span
                className="h-1.5 w-1.5 rounded-full"
                style={{ background: item.color }}
              />
              <span className="max-w-[150px] truncate">{item.name}</span>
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

export function SignalChart({ trends }: { trends: TrendListItem[] }) {
  const top = trends.slice(0, 5);
  const data = buildData(top);

  if (data.length === 0) {
    return (
      <div className="flex h-48 items-center justify-center rounded-xl border border-dashed border-line text-xs text-muted">
        No historical series in this window
      </div>
    );
  }

  return (
    <div>
      <div className="h-56 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={data} margin={{ top: 8, right: 4, left: -22, bottom: 0 }}>
            <CartesianGrid stroke="rgb(var(--line))" strokeDasharray="3 4" vertical={false} />
            <XAxis
              dataKey="label"
              tickLine={false}
              axisLine={false}
              minTickGap={28}
              tick={{ fill: "rgb(var(--muted))", fontSize: 10 }}
            />
            <YAxis
              domain={[0, 100]}
              tickLine={false}
              axisLine={false}
              tick={{ fill: "rgb(var(--muted))", fontSize: 10 }}
              width={30}
            />
            <Tooltip content={<ChartTooltip />} cursor={{ stroke: "rgb(var(--line))" }} />
            {top.map((trend, index) => (
              <Line
                key={trend.id}
                type="monotone"
                dataKey={trend.id}
                name={trend.keyword}
                stroke={COLORS[index % COLORS.length]}
                strokeWidth={1.8}
                dot={false}
                activeDot={{ r: 3 }}
                connectNulls
                isAnimationActive={false}
              />
            ))}
          </LineChart>
        </ResponsiveContainer>
      </div>
      <div className="mt-3 grid gap-1.5">
        {top.map((trend, index) => (
          <div key={trend.id} className="flex items-center justify-between gap-3 text-[11px]">
            <span className="flex min-w-0 items-center gap-2 text-muted">
              <span
                className="h-1.5 w-1.5 shrink-0 rounded-full"
                style={{ background: COLORS[index % COLORS.length] }}
              />
              <span className="truncate">{trend.keyword}</span>
            </span>
            <span className="shrink-0 font-mono text-ink">
              {trend.searchInterest !== null ? trend.searchInterest.toFixed(0) : "—"}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
