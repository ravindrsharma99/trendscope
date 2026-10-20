import { NextRequest } from "next/server";
import { apiError, apiSuccess, guardRateLimit, handleApiError } from "@/lib/api";
import { getTrendArticles } from "@/lib/trends";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const limited = guardRateLimit(request);
  if (limited) return limited;
  try {
    const { id } = await params;
    const articles = await getTrendArticles(decodeURIComponent(id));
    if (!articles) return apiError("TREND_NOT_FOUND", "Trend not found.", 404);
    return apiSuccess({ data: articles, meta: { count: articles.length } }, { cacheSeconds: 30 });
  } catch (error) {
    return handleApiError(error);
  }
}
