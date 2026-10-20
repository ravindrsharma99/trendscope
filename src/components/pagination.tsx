import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";

export function Pagination({
  page,
  totalPages,
  total,
  basePath,
  params
}: {
  page: number;
  totalPages: number;
  total: number;
  basePath: string;
  params: Record<string, string | null | undefined>;
}) {
  if (totalPages <= 1) {
    return (
      <div className="flex items-center justify-between px-1 py-3 text-[11px] text-muted">
        <span>{total} topic{total === 1 ? "" : "s"} in this window</span>
        <span>Page 1 of 1</span>
      </div>
    );
  }

  function href(nextPage: number) {
    const query = new URLSearchParams();
    Object.entries(params).forEach(([key, value]) => {
      if (value && key !== "page") query.set(key, value);
    });
    if (nextPage > 1) query.set("page", String(nextPage));
    const suffix = query.toString();
    return suffix ? `${basePath}?${suffix}` : basePath;
  }

  const pages = Array.from({ length: totalPages }, (_, index) => index + 1).filter(
    (item) => item === 1 || item === totalPages || Math.abs(item - page) <= 1
  );

  return (
    <div className="flex flex-col gap-3 px-1 py-4 sm:flex-row sm:items-center sm:justify-between">
      <span className="text-[11px] text-muted">
        {total} topic{total === 1 ? "" : "s"} · page {page} of {totalPages}
      </span>
      <nav className="flex items-center gap-1" aria-label="Pagination">
        <Link
          href={href(Math.max(1, page - 1))}
          aria-disabled={page === 1}
          className={cn(
            "focus-ring inline-flex h-8 items-center gap-1 rounded-lg border border-line px-2.5 text-xs font-medium text-muted",
            page === 1 ? "pointer-events-none opacity-40" : "hover:bg-raised hover:text-ink"
          )}
        >
          <ChevronLeft className="h-3.5 w-3.5" />
          Prev
        </Link>

        {pages.map((item, index) => {
          const previous = pages[index - 1];
          const showEllipsis = previous && item - previous > 1;
          return (
            <span key={item} className="flex items-center gap-1">
              {showEllipsis ? <span className="px-1 text-xs text-muted">…</span> : null}
              <Link
                href={href(item)}
                aria-current={item === page ? "page" : undefined}
                className={cn(
                  "focus-ring inline-flex h-8 min-w-8 items-center justify-center rounded-lg border px-2 text-xs font-semibold",
                  item === page
                    ? "border-accent/40 bg-accent/15 text-ink"
                    : "border-line text-muted hover:bg-raised hover:text-ink"
                )}
              >
                {item}
              </Link>
            </span>
          );
        })}

        <Link
          href={href(Math.min(totalPages, page + 1))}
          aria-disabled={page === totalPages}
          className={cn(
            "focus-ring inline-flex h-8 items-center gap-1 rounded-lg border border-line px-2.5 text-xs font-medium text-muted",
            page === totalPages
              ? "pointer-events-none opacity-40"
              : "hover:bg-raised hover:text-ink"
          )}
        >
          Next
          <ChevronRight className="h-3.5 w-3.5" />
        </Link>
      </nav>
    </div>
  );
}
