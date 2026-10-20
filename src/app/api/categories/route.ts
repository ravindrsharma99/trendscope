import { NextRequest } from "next/server";
import { z } from "zod";
import { apiError, apiSuccess, guardRateLimit, handleApiError } from "@/lib/api";
import { getCategoriesForLocation } from "@/lib/trends";
import { TREND_PERIODS, type TrendPeriod } from "@/lib/periods";

const schema = z.object({
  location: z.string().trim().min(1).max(160).optional().default("world"),
  period: z.enum(TREND_PERIODS).optional().default("24h")
});

export async function GET(request: NextRequest) {
  const limited = guardRateLimit(request);
  if (limited) return limited;
  try {
    const parsed = schema.parse(Object.fromEntries(request.nextUrl.searchParams));
    const result = await getCategoriesForLocation(
      parsed.location,
      parsed.period as TrendPeriod
    );
    if (!result) return apiError("LOCATION_NOT_FOUND", "Location not found.", 404);
    return apiSuccess(
      {
        data: result.data,
        meta: {
          period: result.period,
          totalCategories: result.data.length,
          totalTrends: result.data.reduce((sum, item) => sum + item.count, 0)
        }
      },
      { cacheSeconds: 120 }
    );
  } catch (error) {
    return handleApiError(error);
  }
}
