import { NextRequest } from "next/server";
import { apiError, apiSuccess, guardRateLimit, handleApiError } from "@/lib/api";
import { getTrendDetail } from "@/lib/trends";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const limited = guardRateLimit(request);
  if (limited) return limited;
  try {
    const { id } = await params;
    const detail = await getTrendDetail(decodeURIComponent(id));
    if (!detail) {
      return apiError("TREND_NOT_FOUND", "Trend not found.", 404);
    }
    return apiSuccess({ data: detail }, { cacheSeconds: 30 });
  } catch (error) {
    return handleApiError(error);
  }
}
