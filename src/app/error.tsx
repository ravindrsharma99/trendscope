"use client";

import { AlertTriangle, RotateCcw } from "lucide-react";

export default function GlobalError({
  error,
  reset
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="mx-auto flex min-h-[60vh] max-w-2xl flex-col items-center justify-center px-6 text-center">
      <span className="flex h-12 w-12 items-center justify-center rounded-2xl border border-negative/25 bg-negative/10 text-negative">
        <AlertTriangle className="h-5 w-5" />
      </span>
      <h1 className="mt-4 text-2xl font-semibold tracking-tight text-ink">
        We couldn&apos;t load this view
      </h1>
      <p className="mt-2 max-w-md text-sm leading-6 text-muted">
        The trend service returned an unexpected error. Your filters are preserved. Try
        again, or check the data service health endpoint.
      </p>
      {error.digest ? (
        <p className="mt-2 font-mono text-[10px] text-muted">Reference: {error.digest}</p>
      ) : null}
      <div className="mt-5 flex gap-2">
        <button
          type="button"
          onClick={reset}
          className="focus-ring inline-flex h-9 items-center gap-2 rounded-lg bg-accent px-4 text-xs font-semibold text-accent-ink"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          Try again
        </button>
        <a
          href="/api/health"
          className="focus-ring inline-flex h-9 items-center rounded-lg border border-line px-4 text-xs font-medium text-ink hover:bg-raised"
        >
          Service health
        </a>
      </div>
    </div>
  );
}
