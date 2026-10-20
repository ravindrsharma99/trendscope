import { NextResponse } from "next/server";
import { ZodError } from "zod";
import { checkRateLimit, rateLimitKey } from "@/lib/rate-limit";

export type ApiErrorBody = {
  error: {
    code: string;
    message: string;
    details?: unknown;
  };
};

export function apiSuccess<T>(
  data: T,
  options?: { status?: number; cacheSeconds?: number; headers?: Record<string, string> }
) {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...options?.headers
  };
  if (options?.cacheSeconds && options.cacheSeconds > 0) {
    headers["Cache-Control"] = `public, s-maxage=${options.cacheSeconds}, stale-while-revalidate=${options.cacheSeconds * 4}`;
  } else {
    headers["Cache-Control"] = "no-store";
  }
  return NextResponse.json(data, { status: options?.status ?? 200, headers });
}

export function apiError(
  code: string,
  message: string,
  status = 400,
  details?: unknown
) {
  const body: ApiErrorBody = { error: { code, message, ...(details ? { details } : {}) } };
  return NextResponse.json(body, {
    status,
    headers: { "Cache-Control": "no-store", "Content-Type": "application/json" }
  });
}

export function handleApiError(error: unknown) {
  if (error instanceof ZodError) {
    return apiError(
      "VALIDATION_ERROR",
      "One or more request parameters are invalid.",
      422,
      error.flatten()
    );
  }
  console.error("[api] unhandled error", error);
  return apiError(
    "INTERNAL_ERROR",
    "Something went wrong while processing the request.",
    500
  );
}

export function guardRateLimit(request: Request): NextResponse | null {
  const result = checkRateLimit(rateLimitKey(request));
  if (result.allowed) return null;
  return NextResponse.json(
    {
      error: {
        code: "RATE_LIMITED",
        message: "Too many requests. Please try again in a minute."
      }
    },
    {
      status: 429,
      headers: {
        "Cache-Control": "no-store",
        "Retry-After": String(Math.max(1, Math.ceil((result.resetAt - Date.now()) / 1000))),
        "X-RateLimit-Limit": String(result.limit),
        "X-RateLimit-Remaining": String(result.remaining)
      }
    }
  );
}
