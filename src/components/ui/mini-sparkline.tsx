import { cn } from "@/lib/utils";

type Point = { v: number; t?: string };

export function MiniSparkline({
  points,
  className,
  stroke,
  fill = true
}: {
  points: Point[];
  className?: string;
  stroke?: string;
  fill?: boolean;
}) {
  if (points.length < 2) {
    return (
      <div className={cn("flex h-8 items-center text-[10px] text-muted", className)}>
        No series
      </div>
    );
  }

  const values = points.map((point) => point.v);
  const min = Math.min(...values);
  const max = Math.max(...values);
  const range = max - min || 1;
  const width = 100;
  const height = 30;

  const coords = points.map((point, index) => {
    const x = (index / (points.length - 1)) * width;
    const y = height - ((point.v - min) / range) * (height - 4) - 2;
    return [x, y] as const;
  });

  const line = coords
    .map(([x, y], index) => `${index === 0 ? "M" : "L"}${x.toFixed(2)},${y.toFixed(2)}`)
    .join(" ");
  const area = `${line} L${width},${height} L0,${height} Z`;
  const color = stroke ?? "rgb(var(--accent))";
  const gradientId = `spark-${Math.abs(values.reduce((sum, v) => sum + Math.round(v * 10), points.length))}`;

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      preserveAspectRatio="none"
      className={cn("h-8 w-full", className)}
      role="img"
      aria-label="Interest trend sparkline"
    >
      {fill ? (
        <>
          <defs>
            <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={color} stopOpacity="0.26" />
              <stop offset="100%" stopColor={color} stopOpacity="0" />
            </linearGradient>
          </defs>
          <path d={area} fill={`url(#${gradientId})`} />
        </>
      ) : null}
      <path
        d={line}
        fill="none"
        stroke={color}
        strokeWidth="1.7"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
