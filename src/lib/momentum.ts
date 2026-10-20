export type MomentumTone =
  | "breakout"
  | "rising"
  | "steady"
  | "cooling"
  | "new"
  | "unrated";

export type MomentumSignal = {
  key: MomentumTone;
  label: string;
  description: string;
};

const NEW_WINDOW_MS = 48 * 60 * 60 * 1000;

/**
 * Derive a transparent momentum label from values the source actually supplied.
 * Growth is never estimated. When a source supplies no growth, the only fallback is
 * a narrow "new" label based on the first detection timestamp.
 */
export function getMomentum(input: {
  trendGrowth: number | null | undefined;
  firstDetectedAt?: Date | string | null;
  lastDetectedAt?: Date | string | null;
}): MomentumSignal {
  const growth = input.trendGrowth;
  if (typeof growth === "number" && Number.isFinite(growth)) {
    if (growth >= 50) {
      return {
        key: "breakout",
        label: "Breakout",
        description: "Source-reported growth is 50% or higher."
      };
    }
    if (growth >= 10) {
      return {
        key: "rising",
        label: "Rising",
        description: "Source-reported growth is between 10% and 50%."
      };
    }
    if (growth <= -10) {
      return {
        key: "cooling",
        label: "Cooling",
        description: "Source-reported change is -10% or lower."
      };
    }
    return {
      key: "steady",
      label: "Steady",
      description: "Source-reported change is between -10% and 10%."
    };
  }

  const first = input.firstDetectedAt ? new Date(input.firstDetectedAt) : null;
  const last = input.lastDetectedAt ? new Date(input.lastDetectedAt) : new Date();
  if (first && !Number.isNaN(first.getTime()) && last.getTime() - first.getTime() <= NEW_WINDOW_MS) {
    return {
      key: "new",
      label: "New",
      description: "First detected within the last 48 hours; growth is not supplied."
    };
  }

  return {
    key: "unrated",
    label: "Unrated",
    description: "This source does not supply a growth value, so no momentum is inferred."
  };
}
