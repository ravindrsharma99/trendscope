import { NextRequest } from "next/server";
import { z } from "zod";
import { apiError, apiSuccess, handleApiError } from "@/lib/api";
import { isAdminRequest } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { invalidateCache } from "@/lib/cache";

const schema = z.object({
  key: z.string().trim().min(1).max(80),
  enabled: z.boolean()
});

export async function PATCH(request: NextRequest) {
  if (!isAdminRequest(request)) {
    return apiError("UNAUTHORIZED", "Sign in to the admin area first.", 401);
  }
  try {
    const parsed = schema.parse(await request.json());
    const provider = await prisma.provider.findUnique({ where: { key: parsed.key } });
    if (!provider) return apiError("PROVIDER_NOT_FOUND", "Provider not found.", 404);

    const updated = await prisma.provider.update({
      where: { key: parsed.key },
      data: { enabled: parsed.enabled, lastError: parsed.enabled ? provider.lastError : null }
    });
    invalidateCache();
    return apiSuccess({ data: { key: updated.key, enabled: updated.enabled } });
  } catch (error) {
    return handleApiError(error);
  }
}
