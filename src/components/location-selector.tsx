"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Check,
  ChevronDown,
  Globe2,
  Loader2,
  MapPin,
  Search,
  X
} from "lucide-react";
import type { SerializedLocation } from "@/lib/locations";
import { cn } from "@/lib/utils";

type ApiResponse = { data: SerializedLocation[] };

export function LocationSelector({
  current,
  breadcrumb,
  supportedLevels,
  className
}: {
  current: SerializedLocation;
  breadcrumb: SerializedLocation[];
  supportedLevels: string[];
  className?: string;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [countries, setCountries] = useState<SerializedLocation[]>([]);
  const [regions, setRegions] = useState<SerializedLocation[]>([]);
  const [cities, setCities] = useState<SerializedLocation[]>([]);
  const [countryPath, setCountryPath] = useState(breadcrumb[1]?.path ?? "world");
  const [regionPath, setRegionPath] = useState(breadcrumb[2]?.path ?? "");
  const [cityPath, setCityPath] = useState(breadcrumb[3]?.path ?? "");
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<SerializedLocation[]>([]);
  const [searching, setSearching] = useState(false);
  const searchInputRef = useRef<HTMLInputElement>(null);

  const supportsRegions = supportedLevels.includes("STATE");
  const supportsCities = supportedLevels.includes("CITY");
  const selectedCountry = countries.find((country) => country.path === countryPath);
  const selectedRegion = regions.find((region) => region.path === regionPath);
  const selectedCity = cities.find((city) => city.path === cityPath);

  useEffect(() => {
    if (!open) return;
    document.body.style.overflow = "hidden";
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  useEffect(() => {
    if (!open) return;
    setLoading(true);
    fetch("/api/locations?type=COUNTRY")
      .then((response) => (response.ok ? response.json() : Promise.reject(response)))
      .then((payload: ApiResponse) => setCountries(payload.data))
      .catch(() => setCountries([]))
      .finally(() => setLoading(false));
  }, [open]);

  useEffect(() => {
    if (!open || !countryPath || countryPath === "world" || !supportsRegions) {
      setRegions([]);
      return;
    }
    let cancelled = false;
    fetch(`/api/locations?parent=${encodeURIComponent(countryPath)}&type=STATE`)
      .then((response) => (response.ok ? response.json() : Promise.reject(response)))
      .then((payload: ApiResponse) => {
        if (!cancelled) setRegions(payload.data);
      })
      .catch(() => {
        if (!cancelled) setRegions([]);
      });
    return () => {
      cancelled = true;
    };
  }, [open, countryPath, supportsRegions]);

  useEffect(() => {
    if (!open || !regionPath || !supportsCities) {
      setCities([]);
      return;
    }
    let cancelled = false;
    fetch(`/api/locations?parent=${encodeURIComponent(regionPath)}&type=CITY`)
      .then((response) => (response.ok ? response.json() : Promise.reject(response)))
      .then((payload: ApiResponse) => {
        if (!cancelled) setCities(payload.data);
      })
      .catch(() => {
        if (!cancelled) setCities([]);
      });
    return () => {
      cancelled = true;
    };
  }, [open, regionPath, supportsCities]);

  useEffect(() => {
    if (!open) return;
    const trimmed = query.trim();
    if (trimmed.length < 2) {
      setResults([]);
      setSearching(false);
      return;
    }
    setSearching(true);
    const timer = setTimeout(() => {
      fetch(`/api/locations?search=${encodeURIComponent(trimmed)}&limit=8`)
        .then((response) => (response.ok ? response.json() : Promise.reject(response)))
        .then((payload: ApiResponse) =>
          setResults(payload.data.filter((location) => location.supported !== false))
        )
        .catch(() => setResults([]))
        .finally(() => setSearching(false));
    }, 250);
    return () => clearTimeout(timer);
  }, [query, open]);

  function openPicker() {
    setCountryPath(breadcrumb[1]?.path ?? "world");
    setRegionPath(breadcrumb[2]?.path ?? "");
    setCityPath(breadcrumb[3]?.path ?? "");
    setQuery("");
    setResults([]);
    setOpen(true);
  }

  function navigate(path: string) {
    setOpen(false);
    router.push(path === "world" ? "/trends/world" : `/trends/${path}`);
  }

  function applySelection() {
    const destination = cityPath || regionPath || countryPath || "world";
    navigate(destination);
  }

  const destinationLabel = useMemo(() => {
    if (selectedCity) return selectedCity.name;
    if (selectedRegion) return selectedRegion.name;
    if (countryPath === "world") return "Worldwide";
    return selectedCountry?.name ?? "Worldwide";
  }, [selectedCity, selectedRegion, selectedCountry, countryPath]);

  const currentLabel =
    current.path === "world" ? "Worldwide" : breadcrumb.map((item) => item.name).slice(1).join(" · ");

  return (
    <>
      <button
        type="button"
        onClick={openPicker}
        className={cn(
          "focus-ring input-shell flex h-10 w-full items-center gap-2 px-3 text-left",
          className
        )}
        aria-haspopup="dialog"
      >
        <MapPin className="h-4 w-4 shrink-0 text-muted" />
        <span className="min-w-0 flex-1 truncate text-sm font-medium text-ink">
          {currentLabel}
        </span>
        <ChevronDown className="h-3.5 w-3.5 shrink-0 text-muted" />
      </button>

      {open ? (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/45 p-0 backdrop-blur-sm sm:items-center sm:p-6"
          role="presentation"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setOpen(false);
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Choose a geographic location"
            className="max-h-[92vh] w-full max-w-xl overflow-y-auto rounded-t-2xl border border-line bg-panel p-5 shadow-2xl sm:rounded-2xl"
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="eyebrow">Geographic explorer</p>
                <h2 className="mt-1 text-lg font-semibold tracking-tight text-ink">
                  Where do you want to look?
                </h2>
                <p className="mt-1 text-xs leading-5 text-muted">
                  World → country → state → city. Only levels supported by the active
                  source are shown.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="focus-ring rounded-lg border border-line p-1.5 text-muted hover:text-ink"
                aria-label="Close location picker"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-4 rounded-xl border border-line bg-raised/40 p-3">
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
                <input
                  ref={searchInputRef}
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder="Search any city or region…"
                  className="h-10 w-full rounded-lg border border-line bg-panel pl-9 pr-9 text-sm text-ink outline-none placeholder:text-muted/70 focus:border-accent/60"
                />
                {searching ? (
                  <Loader2 className="absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 animate-spin text-muted" />
                ) : null}
              </div>

              {query.trim().length >= 2 ? (
                <div className="mt-2 overflow-hidden rounded-lg border border-line bg-panel">
                  {results.length === 0 && !searching ? (
                    <p className="px-3 py-4 text-xs text-muted">No supported locations found.</p>
                  ) : (
                    results.map((location) => (
                      <button
                        key={location.id}
                        type="button"
                        onClick={() => navigate(location.path)}
                        className="flex w-full items-center justify-between gap-3 border-b border-line px-3 py-2.5 text-left text-sm last:border-0 hover:bg-raised"
                      >
                        <span className="min-w-0">
                          <span className="block truncate font-medium text-ink">{location.name}</span>
                          <span className="block truncate text-[11px] text-muted">{location.path}</span>
                        </span>
                        <span className="shrink-0 rounded-full border border-line px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-wide text-muted">
                          {location.type.toLowerCase()}
                        </span>
                      </button>
                    ))
                  )}
                </div>
              ) : null}
            </div>

            <div className="mt-4 grid gap-3">
              <label className="grid gap-1.5">
                <span className="text-[11px] font-semibold uppercase tracking-[0.12em] text-muted">
                  Country
                </span>
                <select
                  value={countryPath}
                  onChange={(event) => {
                    setCountryPath(event.target.value);
                    setRegionPath("");
                    setCityPath("");
                  }}
                  className="h-10 w-full rounded-lg border border-line bg-panel px-3 text-sm text-ink outline-none focus:border-accent/60"
                  disabled={loading}
                >
                  <option value="world">Worldwide</option>
                  {countries.map((country) => (
                    <option key={country.id} value={country.path}>
                      {country.name}
                    </option>
                  ))}
                </select>
              </label>

              {supportsRegions && countryPath !== "world" ? (
                <label className="grid gap-1.5">
                  <span className="text-[11px] font-semibold uppercase tracking-[0.12em] text-muted">
                    State / province
                  </span>
                  <select
                    value={regionPath}
                    onChange={(event) => {
                      setRegionPath(event.target.value);
                      setCityPath("");
                    }}
                    className="h-10 w-full rounded-lg border border-line bg-panel px-3 text-sm text-ink outline-none focus:border-accent/60"
                  >
                    <option value="">Entire {selectedCountry?.name ?? "country"}</option>
                    {regions.map((region) => (
                      <option key={region.id} value={region.path}>
                        {region.name}
                      </option>
                    ))}
                  </select>
                </label>
              ) : null}

              {supportsCities && regionPath ? (
                <label className="grid gap-1.5">
                  <span className="text-[11px] font-semibold uppercase tracking-[0.12em] text-muted">
                    City / metro
                  </span>
                  <select
                    value={cityPath}
                    onChange={(event) => setCityPath(event.target.value)}
                    className="h-10 w-full rounded-lg border border-line bg-panel px-3 text-sm text-ink outline-none focus:border-accent/60"
                  >
                    <option value="">Entire {selectedRegion?.name ?? "region"}</option>
                    {cities.map((city) => (
                      <option key={city.id} value={city.path}>
                        {city.name}
                      </option>
                    ))}
                  </select>
                </label>
              ) : null}
            </div>

            {!supportsCities || !supportsRegions ? (
              <p className="mt-3 rounded-lg border border-line bg-raised/60 px-3 py-2 text-[11px] leading-5 text-muted">
                {!supportsRegions
                  ? "The active data source only supports country-level geography. State and city rankings are hidden rather than fabricated."
                  : "The active source supports country and state levels; city-level coverage is not available."}
              </p>
            ) : null}

            <div className="mt-5 flex flex-col gap-2 border-t border-line pt-4 sm:flex-row sm:items-center sm:justify-between">
              <button
                type="button"
                onClick={() => navigate("world")}
                className="focus-ring inline-flex items-center gap-2 rounded-lg px-2 py-2 text-xs font-semibold text-muted hover:text-ink"
              >
                <Globe2 className="h-3.5 w-3.5" />
                Worldwide overview
              </button>
              <button
                type="button"
                onClick={applySelection}
                className="focus-ring inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-accent px-5 text-sm font-semibold text-accent-ink transition-transform hover:brightness-95 active:scale-[0.99]"
              >
                <Check className="h-4 w-4" />
                Explore {destinationLabel}
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}
