import Link from "next/link";
import { Compass } from "lucide-react";

export default function NotFound() {
  return (
    <div className="mx-auto flex min-h-[60vh] max-w-2xl flex-col items-center justify-center px-6 text-center">
      <span className="flex h-12 w-12 items-center justify-center rounded-2xl border border-line bg-raised text-muted">
        <Compass className="h-5 w-5" />
      </span>
      <p className="eyebrow mt-5">404 · Off the map</p>
      <h1 className="mt-2 text-3xl font-semibold tracking-tight text-ink">
        This location or trend doesn&apos;t exist
      </h1>
      <p className="mt-2 max-w-md text-sm leading-6 text-muted">
        The page may have moved, or the source coverage behind it changed. Start from the
        global dashboard and explore from there.
      </p>
      <Link
        href="/trends/world"
        className="focus-ring mt-5 inline-flex h-10 items-center rounded-lg bg-accent px-5 text-sm font-semibold text-accent-ink"
      >
        Explore worldwide trends
      </Link>
    </div>
  );
}
