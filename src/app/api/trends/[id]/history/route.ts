import { NextRequest } from "next/server";
import { z } from "zod";
import { apiError, apiSuccess, guardRateLimit, handleApiError } from "@/lib/api";
import { getTrendHistory } from "@/lib/trends";
import { TREND_PERIODS, type TrendPeriod } from "@/lib/periods";

const schema = z.object({
  period: z.enum(TREND_PERIODS).optional().default("30d")
});

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const limited = guardRateLimit(request);
  if (limited) return limited;
  try {
    const { id } = await params;
    const parsed = schema.parse(Object.fromEntries(request.nextUrl.searchParams));
    const history = await getTrendHistory(
      decodeURIComponent(id),
      parsed.period as TrendPeriod
    );
    if (!history) return apiError("TREND_NOT_FOUND", "Trend not found.", 404);
    return apiSuccess({ data: history.data, meta: { period: history.period, keyword: history.keyword } }, { cacheSeconds: 30 });
  } catch (error) {
    return handleApiError(error);
  }
}
