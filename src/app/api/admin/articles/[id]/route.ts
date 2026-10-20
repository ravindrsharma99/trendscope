import { NextRequest } from "next/server";
import { z } from "zod";
import { apiError, apiSuccess, handleApiError } from "@/lib/api";
import { isAdminRequest } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { refreshTrendArticleCount } from "@/lib/jobs";
import { invalidateCache } from "@/lib/cache";

const schema = z.object({ isHidden: z.boolean() });

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  if (!isAdminRequest(request)) {
    return apiError("UNAUTHORIZED", "Sign in to the admin area first.", 401);
  }
  try {
    const { id } = await params;
    const parsed = schema.parse(await request.json());
    const article = await prisma.article.findUnique({
      where: { id },
      include: { trends: { select: { trendId: true } } }
    });
    if (!article) return apiError("ARTICLE_NOT_FOUND", "Article not found.", 404);

    await prisma.article.update({
      where: { id },
      data: { isHidden: parsed.isHidden }
    });
    for (const link of article.trends) {
      await refreshTrendArticleCount(link.trendId);
    }
    invalidateCache();
    return apiSuccess({ data: { id, isHidden: parsed.isHidden } });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  if (!isAdminRequest(request)) {
    return apiError("UNAUTHORIZED", "Sign in to the admin area first.", 401);
  }
  try {
    const { id } = await params;
    const article = await prisma.article.findUnique({
      where: { id },
      include: { trends: { select: { trendId: true } } }
    });
    if (!article) return apiError("ARTICLE_NOT_FOUND", "Article not found.", 404);

    await prisma.article.delete({ where: { id } });
    for (const link of article.trends) {
      await refreshTrendArticleCount(link.trendId);
    }
    invalidateCache();
    return apiSuccess({ data: { id, deleted: true } });
  } catch (error) {
    return handleApiError(error);
  }
}
