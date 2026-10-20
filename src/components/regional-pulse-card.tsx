import Link from "next/link";
import { MapPin } from "lucide-react";
import type { RegionalPulseItem } from "@/lib/trends";
import { formatNumber } from "@/lib/utils";

function territoryLabel(parentType: string) {
  switch (parentType) {
    case "WORLD":
      return "Countries";
    case "COUNTRY":
      return "States & regions";
    case "STATE":
      return "Cities & metros";
    default:
      return "Places";
  }
}

function href(path: string) {
  return path === "world" ? "/trends/world" : `/trends/${path}`;
}

export function RegionalPulseCard({
  items,
  parentType
}: {
  items: RegionalPulseItem[];
  parentType: string;
}) {
  if (items.length === 0) return null;
  const maxCount = Math.max(...items.map((item) => item.count), 1);

  return (
    <div className="card p-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="eyebrow">Regional spread</p>
          <h2 className="mt-1 text-sm font-semibold text-ink">
            {territoryLabel(parentType)} with activity
          </h2>
          <p className="mt-0.5 text-[11px] text-muted">
            Detected topics by child location in this window
          </p>
        </div>
        <MapPin className="h-4 w-4 shrink-0 text-muted" />
      </div>

      <div className="mt-3 space-y-1">
        {items.map((item) => (
          <Link
            key={item.id}
            href={href(item.path)}
            className="focus-ring group block rounded-lg px-1 py-1.5 transition-colors hover:bg-raised/60"
          >
            <div className="flex items-center justify-between gap-3 text-[11px]">
              <span className="min-w-0 truncate font-medium text-ink group-hover:text-accent">
                {item.name}
              </span>
              <span className="shrink-0 text-muted">
                {formatNumber(item.count)} topic{item.count === 1 ? "" : "s"}
                {item.avgInterest !== null ? (
                  <span className="ml-1.5 font-mono text-ink">
                    {item.avgInterest.toFixed(0)}
                  </span>
                ) : null}
              </span>
            </div>
            <div className="mt-1 h-1 overflow-hidden rounded-full bg-raised">
              <div
                className="h-full rounded-full bg-accent/80 transition-all"
                style={{ width: `${Math.max(6, (item.count / maxCount) * 100)}%` }}
              />
            </div>
          </Link>
        ))}
      </div>

      <p className="mt-2.5 border-t border-line pt-2 text-[10px] leading-4 text-muted">
        Only child locations with at least one detected topic appear. A missing place is
        a coverage gap, not a zero-interest claim.
      </p>
    </div>
  );
}
