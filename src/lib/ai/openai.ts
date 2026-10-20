import type { AIProvider, SummaryInput, SummaryOutput } from "@/lib/ai/types";

export class OpenAiCompatibleProvider implements AIProvider {
  key = "openai-compatible";
  name = "OpenAI-compatible chat completions";
  model = process.env.AI_MODEL ?? null;
  enabled = Boolean(process.env.AI_API_KEY && process.env.AI_ENABLED === "true");

  async summarize(input: SummaryInput): Promise<SummaryOutput> {
    if (!this.enabled) {
      throw new Error("AI summarisation is disabled or AI_API_KEY is missing.");
    }

    const baseUrl = (process.env.AI_BASE_URL ?? "https://api.openai.com/v1").replace(/\/$/, "");
    const sourceText = input.sources
      .map(
        (source, index) =>
          `[${index + 1}] id=${source.id}\nTitle: ${source.title}\nPublisher: ${source.publisher}\nPublished: ${
            source.publishedAt?.toISOString() ?? "unknown"
          }\nSummary: ${source.summary ?? "No summary available."}`
      )
      .join("\n\n");

    const response = await fetch(`${baseUrl}/chat/completions`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${process.env.AI_API_KEY}`
      },
      body: JSON.stringify({
        model: this.model,
        temperature: 0.2,
        response_format: { type: "json_object" },
        messages: [
          {
            role: "system",
            content:
              "You write careful trend context briefs. Use only the supplied article metadata. Never invent a cause, event, statistic, or location claim. If the sources do not establish why a topic is trending, say that clearly. Distinguish correlation from causation. If sources disagree, state the disagreement. Return JSON only with keys explanation, whyTrending, developments (array), relatedKeywords (array). Keep it factual, concise, and neutral."
          },
          {
            role: "user",
            content: `Topic: ${input.keyword}\nCategory: ${input.category}\nLocation: ${input.locationName}\nSource metric: ${input.sourceMetricLabel ?? "not provided"}\n\nSources:\n${sourceText}\n\nWrite the brief now.`
          }
        ]
      }),
      signal: AbortSignal.timeout(45_000)
    });

    if (!response.ok) {
      throw new Error(`AI provider returned ${response.status}: ${await response.text()}`);
    }

    const payload = (await response.json()) as {
      choices?: { message?: { content?: string } }[];
    };
    const content = payload.choices?.[0]?.message?.content;
    if (!content) throw new Error("AI provider returned an empty response.");

    const parsed = JSON.parse(content) as SummaryOutput;
    return parsed;
  }
}
