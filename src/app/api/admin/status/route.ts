import { NextRequest } from "next/server";
import { apiError, apiSuccess, handleApiError } from "@/lib/api";
import { isAdminRequest } from "@/lib/auth";
import { getAdminSnapshot } from "@/lib/jobs";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  if (!isAdminRequest(request)) {
    return apiError("UNAUTHORIZED", "Sign in to the admin area first.", 401);
  }
  try {
    const snapshot = await getAdminSnapshot();
    return apiSuccess({ data: snapshot });
  } catch (error) {
    return handleApiError(error);
  }
}
