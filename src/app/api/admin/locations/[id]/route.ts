import { NextRequest } from "next/server";
import { z } from "zod";
import { apiError, apiSuccess, handleApiError } from "@/lib/api";
import { isAdminRequest } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { invalidateCache } from "@/lib/cache";

const schema = z.object({ isActive: z.boolean() });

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
    const location = await prisma.location.findUnique({ where: { id } });
    if (!location) return apiError("LOCATION_NOT_FOUND", "Location not found.", 404);

    const updated = await prisma.location.update({
      where: { id },
      data: { isActive: parsed.isActive }
    });
    invalidateCache();
    return apiSuccess({
      data: { id: updated.id, isActive: updated.isActive, path: updated.path }
    });
  } catch (error) {
    return handleApiError(error);
  }
}
