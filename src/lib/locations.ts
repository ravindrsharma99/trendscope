import type { Location, LocationType, Provider } from "@prisma/client";
import { prisma } from "@/lib/db";
import { cached, cacheTtl } from "@/lib/cache";
import { TREND_PERIODS, type TrendPeriod } from "@/lib/periods";

export type SerializedLocation = {
  id: string;
  name: string;
  slug: string;
  path: string;
  type: LocationType;
  parentId: string | null;
  countryCode: string | null;
  timezone: string | null;
  isActive: boolean;
  trendCount?: number;
  supported?: boolean;
};

export function serializeLocation(
  location: Location & { _count?: { trends: number } },
  supported = true
): SerializedLocation {
  return {
    id: location.id,
    name: location.name,
    slug: location.slug,
    path: location.path,
    type: location.type,
    parentId: location.parentId,
    countryCode: location.countryCode,
    timezone: location.timezone,
    isActive: location.isActive,
    trendCount: location._count?.trends,
    supported
  };
}

export type CoverageInfo = {
  periods: TrendPeriod[];
  geographies: LocationType[];
  worldwide: boolean;
  countries: string[] | "all";
  demoMode: boolean;
  providers: Pick<Provider, "key" | "name" | "isMock" | "enabled" | "lastSuccessAt" | "lastError" | "periods" | "geographies" | "coverage" | "homepageUrl" | "description">[];
};

export async function getActiveProviderState(): Promise<CoverageInfo> {
  return cached("dashboard:providers", cacheTtl(), async () => {
    const providers = await prisma.provider.findMany({
      where: { enabled: true },
      orderBy: { key: "asc" }
    });

    const periods = new Set<TrendPeriod>();
    const geographies = new Set<LocationType>();
    let worldwide = false;
    const countries = new Set<string>();

    for (const provider of providers) {
      for (const period of provider.periods) {
        if ((TREND_PERIODS as readonly string[]).includes(period)) {
          periods.add(period as TrendPeriod);
        }
      }
      for (const level of provider.geographies) {
        geographies.add(level as LocationType);
      }
      const coverage = provider.coverage as {
        worldwide?: boolean;
        countries?: string[] | string;
      } | null;
      if (coverage?.worldwide) worldwide = true;
      if (Array.isArray(coverage?.countries)) {
        coverage.countries.forEach((code) => countries.add(code.toUpperCase()));
      }
      if (coverage?.countries === "all") worldwide = true;
    }

    const orderedPeriods = TREND_PERIODS.filter((period) => periods.has(period));
    const allGeographies: LocationType[] = ["WORLD", "COUNTRY", "STATE", "CITY"];
    const orderedGeographies = allGeographies.filter((level) => geographies.has(level));

    return {
      periods: orderedPeriods.length ? orderedPeriods : [...TREND_PERIODS],
      geographies: orderedGeographies.length ? orderedGeographies : allGeographies,
      worldwide,
      countries: worldwide ? "all" : [...countries],
      demoMode: providers.some((provider) => provider.isMock),
      providers: providers.map((provider) => ({
        key: provider.key,
        name: provider.name,
        isMock: provider.isMock,
        enabled: provider.enabled,
        lastSuccessAt: provider.lastSuccessAt,
        lastError: provider.lastError,
        periods: provider.periods,
        geographies: provider.geographies,
        coverage: provider.coverage,
        homepageUrl: provider.homepageUrl,
        description: provider.description
      }))
    };
  });
}

export async function resolveLocation(pathOrId?: string | null): Promise<Location | null> {
  if (!pathOrId || pathOrId === "world") {
    return prisma.location.findUnique({ where: { path: "world" } });
  }
  const byPath = await prisma.location.findUnique({ where: { path: pathOrId } });
  if (byPath) return byPath;
  return prisma.location.findUnique({ where: { id: pathOrId } });
}

export async function getLocationBreadcrumb(location: Location): Promise<SerializedLocation[]> {
  const segments = location.path.split("/");
  const paths = segments.map((_, index) => segments.slice(0, index + 1).join("/"));
  const locations = await prisma.location.findMany({ where: { path: { in: paths } } });
  const byPath = new Map(locations.map((item) => [item.path, item]));
  return paths
    .map((path) => byPath.get(path))
    .filter((item): item is Location => Boolean(item))
    .map((item) => serializeLocation(item));
}

export async function getLocations(options: {
  parentId?: string | null;
  parentPath?: string | null;
  type?: LocationType | null;
  search?: string | null;
  includeInactive?: boolean;
  limit?: number;
}): Promise<{ data: SerializedLocation[]; coverage: CoverageInfo }> {
  const coverage = await getActiveProviderState();
  let parentId = options.parentId ?? null;

  if (options.parentPath) {
    const parent = await resolveLocation(options.parentPath);
    parentId = parent?.id ?? null;
  }

  const locations = await prisma.location.findMany({
    where: {
      ...(parentId ? { parentId } : {}),
      ...(options.type ? { type: options.type } : {}),
      ...(options.includeInactive ? {} : { isActive: true }),
      ...(options.search
        ? { name: { contains: options.search, mode: "insensitive" as const } }
        : {})
    },
    include: { _count: { select: { trends: true } } },
    orderBy: [{ type: "asc" }, { name: "asc" }],
    take: Math.min(options.limit ?? 100, 250)
  });

  const data = locations
    .filter((location) => {
      if (!coverage.worldwide && coverage.countries !== "all" && location.type === "COUNTRY") {
        return Boolean(location.countryCode && coverage.countries.includes(location.countryCode));
      }
      return true;
    })
    .map((location) =>
      serializeLocation(
        location,
        coverage.geographies.includes(location.type)
      )
    );

  return { data, coverage };
}

export async function getLocationTreeForApi(path: string) {
  const location = await resolveLocation(path);
  if (!location) return null;
  const [breadcrumb, children] = await Promise.all([
    getLocationBreadcrumb(location),
    getLocations({ parentId: location.id })
  ]);
  return { location: serializeLocation(location), breadcrumb, children: children.data };
}
