import { prisma } from "@/lib/db";
import { apiSuccess, handleApiError } from "@/lib/api";

export const dynamic = "force-dynamic";

export async function GET() {
  const startedAt = Date.now();
  try {
    await prisma.$queryRaw`SELECT 1`;
    return apiSuccess({
      status: "ok",
      service: "trendscope-web",
      database: "ok",
      timestamp: new Date().toISOString(),
      latencyMs: Date.now() - startedAt,
      version: "0.1.0"
    });
  } catch (error) {
    console.error("[health] database check failed", error);
    return handleApiError(error);
  }
}
