import { NextRequest } from "next/server";
import { z } from "zod";
import { apiError, apiSuccess, guardRateLimit, handleApiError } from "@/lib/api";
import { getActiveProviderState, resolveLocation } from "@/lib/locations";
import { getTrends } from "@/lib/trends";
import { TREND_PERIODS, type TrendPeriod } from "@/lib/periods";

const querySchema = z.object({
  location: z.string().trim().min(1).max(160).optional().default("world"),
  period: z.enum(TREND_PERIODS).optional().default("24h"),
  category: z.string().trim().max(80).optional(),
  page: z.coerce.number().int().min(1).max(10_000).optional().default(1),
  limit: z.coerce.number().int().min(1).max(100).optional().default(20),
  search: z.string().trim().max(120).optional()
});

export async function GET(request: NextRequest) {
  const limited = guardRateLimit(request);
  if (limited) return limited;

  try {
    const parsed = querySchema.parse(Object.fromEntries(request.nextUrl.searchParams));
    const location = await resolveLocation(parsed.location);
    if (!location) {
      return apiError("LOCATION_NOT_FOUND", `No location found for "${parsed.location}".`, 404);
    }

    const coverage = await getActiveProviderState();
    if (!coverage.periods.includes(parsed.period as TrendPeriod)) {
      return apiError(
        "PERIOD_NOT_SUPPORTED",
        `The selected source does not provide a ${parsed.period} window. Supported: ${coverage.periods.join(", ")}.`,
        422,
        { supportedPeriods: coverage.periods }
      );
    }

    const result = await getTrends({
      locationPath: location.path,
      period: parsed.period as TrendPeriod,
      category: parsed.category,
      search: parsed.search,
      page: parsed.page,
      limit: parsed.limit
    });

    if (!result) {
      return apiError("LOCATION_NOT_FOUND", "Location not found.", 404);
    }

    return apiSuccess(result, { cacheSeconds: 30 });
  } catch (error) {
    return handleApiError(error);
  }
}
