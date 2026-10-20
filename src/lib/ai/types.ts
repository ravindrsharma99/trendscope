import { z } from "zod";

export type SummarySource = {
  id: string;
  title: string;
  publisher: string;
  summary: string | null;
  publishedAt: Date | null;
};

export type SummaryInput = {
  keyword: string;
  category: string;
  locationName: string;
  sourceMetricLabel: string | null;
  sources: SummarySource[];
};

export type SummaryOutput = {
  explanation: string;
  whyTrending: string;
  developments: string[];
  relatedKeywords: string[];
};

export interface AIProvider {
  key: string;
  name: string;
  model: string | null;
  enabled: boolean;
  summarize(input: SummaryInput): Promise<SummaryOutput>;
}

export const summaryOutputSchema = z.object({
  explanation: z.string().min(10).max(1200),
  whyTrending: z.string().min(10).max(1600),
  developments: z.array(z.string().min(3).max(400)).max(8).default([]),
  relatedKeywords: z.array(z.string().min(2).max(80)).max(12).default([])
});
