import type { MomentumSignal } from "@/lib/momentum";

export type ComparePoint = {
  recordedAt: string;
  interestValue: number;
};

export type CompareSeries = {
  id: string;
  keyword: string;
  slug: string;
  category: string;
  location: { name: string; path: string; type: string };
  provider: string;
  isDemo: boolean;
  searchInterest: number | null;
  trendGrowth: number | null;
  articleCount: number;
  momentum: MomentumSignal;
  points: ComparePoint[];
};

export type ComparePayload = {
  data: {
    period: string;
    series: CompareSeries[];
    maxPoints: number;
  };
  meta: {
    count: number;
    generatedAt: string;
  };
};
