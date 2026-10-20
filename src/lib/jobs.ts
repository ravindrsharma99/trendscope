import type { JobType } from "@prisma/client";
import { prisma } from "@/lib/db";
import { runIngestion } from "@/lib/ingest";
import { refreshArticlesForTrends } from "@/lib/content";
import { runSummarization } from "@/lib/ai";
import { invalidateCache } from "@/lib/cache";

export function isJobType(value: string): value is JobType {
  return ["INGEST", "ARTICLES", "SUMMARIZE", "REFRESH_ARTICLES"].includes(value);
}

export async function enqueueJob(options: {
  type: JobType;
  providerKey?: string | null;
  triggeredBy?: string;
}) {
  const job = await prisma.ingestionJob.create({
    data: {
      type: options.type,
      providerKey: options.providerKey ?? null,
      triggeredBy: options.triggeredBy ?? "admin"
    }
  });
  console.info("[jobs] queued", job.id, options.type);
  return job;
}

export async function processJob(jobId: string) {
  const job = await prisma.ingestionJob.findUnique({ where: { id: jobId } });
  if (!job) throw new Error(`Job ${jobId} not found.`);
  if (job.status !== "QUEUED" && job.status !== "FAILED") {
    throw new Error(`Job ${jobId} is not runnable (status ${job.status}).`);
  }

  const attempts = job.attempts + 1;
  await prisma.ingestionJob.update({
    where: { id: job.id },
    data: { status: "RUNNING", startedAt: new Date(), attempts, error: null }
  });

  try {
    let stats: unknown;
    switch (job.type) {
      case "INGEST":
        stats = await runIngestion({
          providerKeys: job.providerKey ? [job.providerKey] : undefined
        });
        break;
      case "ARTICLES":
      case "REFRESH_ARTICLES":
        stats = await refreshArticlesForTrends(10);
        break;
      case "SUMMARIZE":
        stats = await runSummarization(10);
        break;
    }

    await prisma.ingestionJob.update({
      where: { id: job.id },
      data: {
        status: "SUCCEEDED",
        finishedAt: new Date(),
        stats: stats as object
      }
    });
    return { status: "SUCCEEDED" as const, stats };
  } catch (error) {
    const message = (error as Error).message;
    const shouldRetry = attempts < job.maxAttempts;
    const backoffMs = Math.min(30 * 60_000, 60_000 * 2 ** Math.max(0, attempts - 1));
    await prisma.ingestionJob.update({
      where: { id: job.id },
      data: {
        status: shouldRetry ? "QUEUED" : "FAILED",
        error: message,
        finishedAt: shouldRetry ? null : new Date(),
        runAfter: new Date(Date.now() + backoffMs)
      }
    });
    console.error("[jobs] failed", job.id, message);
    return { status: shouldRetry ? ("QUEUED" as const) : ("FAILED" as const), error: message };
  }
}

export async function processQueuedJobs(max = 2) {
  const jobs = await prisma.ingestionJob.findMany({
    where: { status: "QUEUED", runAfter: { lte: new Date() } },
    orderBy: { createdAt: "asc" },
    take: max
  });
  const results = [];
  for (const job of jobs) {
    results.push(await processJob(job.id));
  }
  return results;
}

export async function getAdminSnapshot() {
  const [
    providers,
    jobs,
    articleCount,
    hiddenCount,
    trendCount,
    locationCount,
    statuses,
    recentArticles,
    locations
  ] = await Promise.all([
    prisma.provider.findMany({ orderBy: { key: "asc" } }),
    prisma.ingestionJob.findMany({ orderBy: { createdAt: "desc" }, take: 20 }),
    prisma.article.count(),
    prisma.article.count({ where: { isHidden: true } }),
    prisma.trend.count(),
    prisma.location.count({ where: { isActive: true } }),
    prisma.systemStatus.findMany(),
    prisma.article.findMany({
      orderBy: { fetchedAt: "desc" },
      take: 15,
      select: {
        id: true,
        title: true,
        publisher: true,
        canonicalUrl: true,
        fetchedAt: true,
        isHidden: true,
        isDemo: true,
        _count: { select: { trends: true } }
      }
    }),
    prisma.location.findMany({
      orderBy: { path: "asc" },
      select: {
        id: true,
        name: true,
        path: true,
        type: true,
        countryCode: true,
        isActive: true,
        _count: { select: { trends: true } }
      }
    })
  ]);

  const lastSuccess = providers
    .map((provider) => provider.lastSuccessAt)
    .filter((value): value is Date => Boolean(value))
    .sort((a, b) => b.getTime() - a.getTime())[0] ?? null;

  return {
    providers,
    jobs,
    articles: recentArticles,
    locations,
    stats: {
      articleCount,
      hiddenCount,
      trendCount,
      locationCount,
      lastSuccess
    },
    system: Object.fromEntries(statuses.map((status) => [status.key, status.value])),
    generatedAt: new Date()
  };
}

export async function refreshTrendArticleCount(trendId: string) {
  const count = await prisma.trendArticle.count({
    where: { trendId, article: { isHidden: false } }
  });
  await prisma.trend.update({ where: { id: trendId }, data: { articleCount: count } });
  invalidateCache("trends:");
  invalidateCache("trend:");
}
