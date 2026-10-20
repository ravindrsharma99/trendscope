import { describe, expect, it } from "vitest";
import { getMomentum } from "@/lib/momentum";

describe("getMomentum", () => {
  it("classifies source-reported growth without inventing values", () => {
    expect(getMomentum({ trendGrowth: 75 }).key).toBe("breakout");
    expect(getMomentum({ trendGrowth: 12 }).key).toBe("rising");
    expect(getMomentum({ trendGrowth: 2 }).key).toBe("steady");
    expect(getMomentum({ trendGrowth: -18 }).key).toBe("cooling");
  });

  it("uses a narrow new label only when growth is absent and detection is recent", () => {
    const now = new Date("2026-10-20T12:00:00Z");
    const recent = getMomentum({
      trendGrowth: null,
      firstDetectedAt: new Date(now.getTime() - 60 * 60 * 1000),
      lastDetectedAt: now
    });
    expect(recent.key).toBe("new");

    const older = getMomentum({
      trendGrowth: null,
      firstDetectedAt: new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000),
      lastDetectedAt: now
    });
    expect(older.key).toBe("unrated");
    expect(older.description).toContain("does not supply");
  });
});
