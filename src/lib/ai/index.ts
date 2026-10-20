import { prisma } from "@/lib/db";
import { invalidateCache } from "@/lib/cache";
import { OpenAiCompatibleProvider } from "@/lib/ai/openai";
import { summaryOutputSchema } from "@/lib/ai/types";
import type { AIProvider } from "@/lib/ai/types";

export function getAIProvider(): AIProvider {
  return new OpenAiCompatibleProvider();
}

export async function generateInsightForTrend(trendId: string): Promise<boolean> {
  const provider = getAIProvider();
  if (!provider.enabled) return false;

  const trend = await prisma.trend.findUnique({
    where: { id: trendId },
    include: {
      location: { select: { name: true } },
      articles: {
        where: { article: { isHidden: false } },
        orderBy: { relevanceScore: "desc" },
        take: Number(process.env.AI_MAX_ARTICLES ?? "5"),
        include: { article: true }
      }
    }
  });

  if (!trend || trend.articles.length === 0) return false;

  const result = await provider.summarize({
    keyword: trend.keyword,
    category: trend.category,
    locationName: trend.location.name,
    sourceMetricLabel: trend.sourceMetricLabel,
    sources: trend.articles.map(({ article }) => ({
      id: article.id,
      title: article.title,
      publisher: article.publisher,
      summary: article.summary,
      publishedAt: article.publishedAt
    }))
  });

  const validated = summaryOutputSchema.parse(result);
  await prisma.topicInsight.upsert({
    where: { trendId },
    create: {
      trendId,
      explanation: validated.explanation,
      whyTrending: validated.whyTrending,
      developments: validated.developments,
      relatedKeywords: validated.relatedKeywords,
      sourceArticleIds: trend.articles.map(({ article }) => article.id),
      provider: provider.key,
      model: provider.model,
      isAiGenerated: true,
      isDemo: false
    },
    update: {
      explanation: validated.explanation,
      whyTrending: validated.whyTrending,
      developments: validated.developments,
      relatedKeywords: validated.relatedKeywords,
      sourceArticleIds: trend.articles.map(({ article }) => article.id),
      provider: provider.key,
      model: provider.model,
      isAiGenerated: true,
      isDemo: false,
      generatedAt: new Date()
    }
  });

  invalidateCache("trend:");
  return true;
}

export async function runSummarization(limit = 10): Promise<{
  processed: number;
  generated: number;
  skipped: boolean;
}> {
  const provider = getAIProvider();
  if (!provider.enabled) {
    return { processed: 0, generated: 0, skipped: true };
  }

  const trends = await prisma.trend.findMany({
    where: {
      lastDetectedAt: { gte: new Date(Date.now() - 24 * 60 * 60 * 1000) },
      articles: { some: { article: { isHidden: false } } }
    },
    orderBy: [{ articleCount: "desc" }, { lastDetectedAt: "desc" }],
    take: limit,
    select: { id: true }
  });

  let generated = 0;
  for (const trend of trends) {
    try {
      if (await generateInsightForTrend(trend.id)) generated += 1;
    } catch (error) {
      console.error("[ai] summary failed", trend.id, error);
    }
  }

  return { processed: trends.length, generated, skipped: false };
}
