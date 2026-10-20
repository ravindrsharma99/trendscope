type Bucket = {
  count: number;
  resetAt: number;
};

const buckets = new Map<string, Bucket>();

export type RateLimitResult = {
  allowed: boolean;
  limit: number;
  remaining: number;
  resetAt: number;
};

export function checkRateLimit(
  key: string,
  limitPerMinute = Number(process.env.RATE_LIMIT_PER_MINUTE ?? "120")
): RateLimitResult {
  const now = Date.now();
  const existing = buckets.get(key);

  if (!existing || existing.resetAt <= now) {
    const resetAt = now + 60_000;
    buckets.set(key, { count: 1, resetAt });
    return { allowed: true, limit: limitPerMinute, remaining: limitPerMinute - 1, resetAt };
  }

  existing.count += 1;
  const remaining = Math.max(0, limitPerMinute - existing.count);
  return {
    allowed: existing.count <= limitPerMinute,
    limit: limitPerMinute,
    remaining,
    resetAt: existing.resetAt
  };
}

export function rateLimitKey(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  const ip = forwarded?.split(",")[0]?.trim() || request.headers.get("x-real-ip") || "local";
  const url = new URL(request.url);
  return `${ip}:${url.pathname}`;
}

// Opportunistic cleanup for long-running servers.
if (typeof setInterval !== "undefined") {
  const interval = setInterval(
    () => {
      const now = Date.now();
      for (const [key, bucket] of buckets.entries()) {
        if (bucket.resetAt <= now) buckets.delete(key);
      }
    },
    5 * 60 * 1000
  );
  interval.unref?.();
}
