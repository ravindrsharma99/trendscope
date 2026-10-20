import { NextRequest } from "next/server";
import { z } from "zod";
import { apiError, apiSuccess, guardRateLimit, handleApiError } from "@/lib/api";
import { prisma } from "@/lib/db";
import { getActiveProviderState } from "@/lib/locations";
import { getMomentum } from "@/lib/momentum";
import { periodCutoff, TREND_PERIODS, type TrendPeriod } from "@/lib/periods";

const MAX_SERIES = 4;
const MAX_POINTS = 60;

const querySchema = z.object({
  ids: z.string().trim().min(1).max(400),
  period: z.enum(TREND_PERIODS).optional().default("7d")
});

function downsample<T>(items: T[], max: number): T[] {
  if (items.length <= max) return items;
  const step = (items.length - 1) / (max - 1);
  return Array.from({ length: max }, (_, index) => items[Math.round(index * step)]);
}

export async function GET(request: NextRequest) {
  const limited = guardRateLimit(request);
  if (limited) return limited;

  try {
    const parsed = querySchema.parse(Object.fromEntries(request.nextUrl.searchParams));
    const ids = Array.from(
      new Set(
        parsed.ids
          .split(",")
          .map((id) => id.trim())
          .filter(Boolean)
      )
    );

    if (ids.length < 2) {
      return apiError(
        "COMPARISON_TOO_SMALL",
        "Choose at least two saved signals to compare.",
        422
      );
    }
    if (ids.length > MAX_SERIES) {
      return apiError(
        "COMPARISON_TOO_LARGE",
        `Compare up to ${MAX_SERIES} signals at a time.`,
        422
      );
    }

    const coverage = await getActiveProviderState();
    if (!coverage.periods.includes(parsed.period as TrendPeriod)) {
      return apiError(
        "PERIOD_NOT_SUPPORTED",
        `The active source does not provide a ${parsed.period} window.`,
        422,
        { supportedPeriods: coverage.periods }
      );
    }

    const trends = await prisma.trend.findMany({
      where: { id: { in: ids } },
      include: { provider: true, location: true }
    });
    const byId = new Map(trends.map((trend) => [trend.id, trend]));
    const ordered = ids.flatMap((id) => {
      const trend = byId.get(id);
      return trend ? [trend] : [];
    });
    if (ordered.length !== ids.length) {
      return apiError(
        "TREND_NOT_FOUND",
        "One or more signals in this comparison no longer exist.",
        404
      );
    }

    const cutoff = periodCutoff(parsed.period as TrendPeriod);
    const snapshots = await prisma.trendSnapshot.findMany({
      where: { trendId: { in: ids }, recordedAt: { gte: cutoff } },
      orderBy: { recordedAt: "asc" },
      select: { trendId: true, interestValue: true, recordedAt: true }
    });
    const pointsByTrend = new Map<
      string,
      { recordedAt: string; interestValue: number }[]
    >();
    for (const snapshot of snapshots) {
      const list = pointsByTrend.get(snapshot.trendId) ?? [];
      list.push({
        recordedAt: snapshot.recordedAt.toISOString(),
        interestValue: snapshot.interestValue
      });
      pointsByTrend.set(snapshot.trendId, list);
    }

    const series = ordered.map((trend) => ({
      id: trend.id,
      keyword: trend.keyword,
      slug: trend.slug,
      category: trend.category,
      location: {
        name: trend.location.name,
        path: trend.location.path,
        type: trend.location.type
      },
      provider: trend.provider.name,
      isDemo: trend.provider.isMock,
      searchInterest: trend.searchInterest,
      trendGrowth: trend.trendGrowth,
      articleCount: trend.articleCount,
      momentum: getMomentum({
        trendGrowth: trend.trendGrowth,
        firstDetectedAt: trend.firstDetectedAt,
        lastDetectedAt: trend.lastDetectedAt
      }),
      points: downsample(pointsByTrend.get(trend.id) ?? [], MAX_POINTS)
    }));

    return apiSuccess(
      {
        data: {
          period: parsed.period,
          series,
          maxPoints: MAX_POINTS
        },
        meta: {
          count: series.length,
          generatedAt: new Date().toISOString()
        }
      },
      { cacheSeconds: 30 }
    );
  } catch (error) {
    return handleApiError(error);
  }
}
