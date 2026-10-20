import { NextRequest } from "next/server";
import { z } from "zod";
import { apiError, apiSuccess, guardRateLimit, handleApiError } from "@/lib/api";
import { getLocations, resolveLocation } from "@/lib/locations";

const schema = z.object({
  parentId: z.string().trim().max(80).optional(),
  parent: z.string().trim().max(160).optional(),
  type: z.enum(["WORLD", "COUNTRY", "STATE", "CITY"]).optional(),
  search: z.string().trim().max(120).optional(),
  limit: z.coerce.number().int().min(1).max(250).optional().default(100)
});

export async function GET(request: NextRequest) {
  const limited = guardRateLimit(request);
  if (limited) return limited;
  try {
    const parsed = schema.parse(Object.fromEntries(request.nextUrl.searchParams));
    if (parsed.parent) {
      const parent = await resolveLocation(parsed.parent);
      if (!parent) return apiError("LOCATION_NOT_FOUND", "Parent location not found.", 404);
    }

    const result = await getLocations({
      parentId: parsed.parentId,
      parentPath: parsed.parent,
      type: parsed.type,
      search: parsed.search,
      limit: parsed.limit
    });

    return apiSuccess(
      {
        data: result.data,
        meta: {
          count: result.data.length,
          supportedLevels: result.coverage.geographies,
          demoMode: result.coverage.demoMode,
          countries: result.coverage.countries
        }
      },
      { cacheSeconds: 300 }
    );
  } catch (error) {
    return handleApiError(error);
  }
}
