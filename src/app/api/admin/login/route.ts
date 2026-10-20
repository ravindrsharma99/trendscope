import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { apiError, apiSuccess, handleApiError } from "@/lib/api";
import { adminCookieOptions, createAdminSessionToken, verifyPassword } from "@/lib/auth";
import { checkRateLimit } from "@/lib/rate-limit";

const schema = z.object({ password: z.string().min(1).max(256) });

export async function POST(request: NextRequest) {
  try {
    const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "local";
    const limit = checkRateLimit(`admin-login:${ip}`, 8);
    if (!limit.allowed) {
      return apiError("RATE_LIMITED", "Too many login attempts. Try again shortly.", 429);
    }

    const body = await request.json();
    const parsed = schema.parse(body);
    if (!verifyPassword(parsed.password)) {
      return apiError("INVALID_CREDENTIALS", "Incorrect password.", 401);
    }

    const response = NextResponse.json(
      { data: { authenticated: true } },
      { headers: { "Cache-Control": "no-store" } }
    );
    response.cookies.set(
      "trendscope_admin",
      createAdminSessionToken(),
      adminCookieOptions
    );
    return response;
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE() {
  const response = apiSuccess({ authenticated: false });
  response.cookies.set("trendscope_admin", "", { ...adminCookieOptions, maxAge: 0 });
  return response;
}
