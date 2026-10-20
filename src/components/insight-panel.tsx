import Link from "next/link";
import {
  BookOpen,
  Bot,
  ExternalLink,
  FileText,
  FlaskConical,
  Info,
  Quote,
  Sparkles
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import type { InsightView } from "@/lib/trends";
import { formatDateTime } from "@/lib/utils";

export function InsightPanel({ insight }: { insight: InsightView | null }) {
  if (!insight) {
    return (
      <div className="card p-5">
        <div className="flex items-center gap-2">
          <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-raised text-muted">
            <Sparkles className="h-3.5 w-3.5" />
          </span>
          <div>
            <p className="eyebrow">Topic context</p>
            <h2 className="text-sm font-semibold text-ink">No summary generated yet</h2>
          </div>
        </div>
        <p className="mt-3 text-sm leading-6 text-muted">
          AI summarisation is optional and currently disabled or has not run for this
          topic. The linked sources below remain available for direct reading. TrendScope
          never fills this gap with invented context.
        </p>
      </div>
    );
  }

  return (
    <div className="card overflow-hidden">
      <div className="border-b border-line bg-raised/25 px-5 py-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-accent/15 text-ink">
              {insight.isAiGenerated ? (
                <Bot className="h-3.5 w-3.5" />
              ) : (
                <FlaskConical className="h-3.5 w-3.5" />
              )}
            </span>
            <div>
              <p className="eyebrow">Topic context</p>
              <h2 className="text-sm font-semibold text-ink">
                {insight.isDemo
                  ? "Demo editorial summary"
                  : insight.isAiGenerated
                    ? "AI-generated source brief"
                    : "Source-based summary"}
              </h2>
            </div>
          </div>
          <div className="flex items-center gap-1.5">
            {insight.isDemo ? <Badge variant="demo">Demo</Badge> : null}
            {insight.isAiGenerated ? (
              <Badge variant="accent">
                <Bot className="h-2.5 w-2.5" />
                AI
              </Badge>
            ) : (
              <Badge variant="outline">Editorial</Badge>
            )}
          </div>
        </div>
      </div>

      <div className="space-y-5 p-5">
        <div>
          <h3 className="text-[11px] font-semibold uppercase tracking-[0.13em] text-muted">
            What it is
          </h3>
          <p className="mt-2 text-sm leading-7 text-ink/90">{insight.explanation}</p>
        </div>

        <div className="rounded-xl border border-line bg-raised/30 p-4">
          <h3 className="text-[11px] font-semibold uppercase tracking-[0.13em] text-muted">
            Why it may be surfacing
          </h3>
          <p className="mt-2 text-sm leading-7 text-ink/90">{insight.whyTrending}</p>
        </div>

        {insight.developments.length > 0 ? (
          <div>
            <h3 className="text-[11px] font-semibold uppercase tracking-[0.13em] text-muted">
              Developments in the sources
            </h3>
            <ul className="mt-2 space-y-2">
              {insight.developments.map((development, index) => (
                <li key={index} className="flex gap-2.5 text-sm leading-6 text-muted">
                  <span className="mt-2 h-1 w-1 shrink-0 rounded-full bg-accent" />
                  {development}
                </li>
              ))}
            </ul>
          </div>
        ) : null}

        {insight.relatedKeywords.length > 0 ? (
          <div>
            <h3 className="text-[11px] font-semibold uppercase tracking-[0.13em] text-muted">
              Related keywords
            </h3>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {insight.relatedKeywords.map((keyword) => (
                <span
                  key={keyword}
                  className="rounded-full border border-line bg-panel px-2.5 py-1 text-[11px] text-muted"
                >
                  {keyword}
                </span>
              ))}
            </div>
          </div>
        ) : null}

        {insight.sources.length > 0 ? (
          <div className="border-t border-line pt-4">
            <h3 className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.13em] text-muted">
              <Quote className="h-3 w-3" />
              Cited sources
            </h3>
            <ol className="mt-2 space-y-2">
              {insight.sources.map((source, index) => (
                <li key={source.id} className="flex gap-2 text-xs leading-5">
                  <span className="font-mono text-muted">[{index + 1}]</span>
                  <div className="min-w-0">
                    <a
                      href={source.canonicalUrl}
                      target="_blank"
                      rel="noreferrer noopener"
                      className="line-clamp-1 font-medium text-ink underline decoration-accent/60 decoration-2 underline-offset-4 hover:decoration-accent"
                    >
                      {source.title}
                    </a>
                    <p className="text-muted">
                      {source.publisher} · {formatDateTime(source.publishedAt)}
                    </p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        ) : null}

        <div className="flex items-start gap-2 rounded-lg bg-raised/50 px-3 py-2.5 text-[10px] leading-4 text-muted">
          <Info className="mt-0.5 h-3 w-3 shrink-0" />
          <span>
            {insight.isDemo
              ? "Demo context is derived only from sample article metadata. It does not describe a real event or cause."
              : "Generated with cited sources. Correlation is not presented as causation, and unsupported geographic claims are excluded."}{" "}
            Generated {formatDateTime(insight.generatedAt)}
            {insight.model ? ` · ${insight.model}` : ""}.{" "}
            <Link href="/methodology#ai" className="underline underline-offset-2">
              AI methodology
            </Link>
          </span>
        </div>
      </div>
    </div>
  );
}

export function ArticleList({
  articles,
  relatedQueries
}: {
  articles: InsightView["sources"];
  relatedQueries: string[];
}) {
  return (
    <div className="card">
      <div className="flex flex-wrap items-end justify-between gap-3 border-b border-line px-5 py-4">
        <div>
          <p className="eyebrow">Related coverage</p>
          <h2 className="mt-1 text-sm font-semibold text-ink">Articles &amp; source links</h2>
          <p className="mt-0.5 text-[11px] text-muted">
            Headlines, short summaries, and attribution only. No full article text is
            republished.
          </p>
        </div>
        <span className="inline-flex items-center gap-1 rounded-full border border-line bg-raised px-2.5 py-1 text-[10px] font-medium text-muted">
          <FileText className="h-3 w-3" />
          {articles.length} source{articles.length === 1 ? "" : "s"}
        </span>
      </div>

      {articles.length === 0 ? (
        <div className="px-5 py-12 text-center">
          <BookOpen className="mx-auto h-6 w-6 text-muted" />
          <p className="mt-3 text-sm font-medium text-ink">No related articles yet</p>
          <p className="mx-auto mt-1 max-w-md text-xs leading-5 text-muted">
            The article ingestion service may not have run for this topic. Related search
            terms are still shown where the source provides them.
          </p>
        </div>
      ) : (
        <div className="divide-y divide-line">
          {articles.map((article, index) => (
            <article key={article.id} className="px-5 py-5 transition-colors hover:bg-raised/25">
              <div className="flex items-start gap-3">
                <span className="mt-0.5 shrink-0 rounded-md border border-line bg-raised px-1.5 py-1 font-mono text-[10px] text-muted">
                  {(index + 1).toString().padStart(2, "0")}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-[10px] font-semibold uppercase tracking-[0.12em] text-muted">
                      {article.publisher}
                    </span>
                    {article.isDemo ? <Badge variant="demo">Demo</Badge> : null}
                    <span className="text-[10px] text-muted">
                      {formatDateTime(article.publishedAt)}
                    </span>
                  </div>
                  <h3 className="mt-1.5 text-sm font-semibold leading-6 text-ink">
                    <a
                      href={article.canonicalUrl}
                      target="_blank"
                      rel="noreferrer noopener"
                      className="decoration-accent decoration-2 underline-offset-4 hover:underline"
                    >
                      {article.title}
                    </a>
                  </h3>
                  {article.summary ? (
                    <p className="mt-1.5 line-clamp-3 text-xs leading-5 text-muted">
                      {article.summary}
                    </p>
                  ) : null}
                  <div className="mt-2 flex flex-wrap items-center gap-3">
                    <a
                      href={article.canonicalUrl}
                      target="_blank"
                      rel="noreferrer noopener"
                      className="focus-ring inline-flex items-center gap-1 rounded text-[11px] font-semibold text-ink hover:text-accent"
                    >
                      Read at publisher
                      <ExternalLink className="h-3 w-3" />
                    </a>
                    {article.author ? (
                      <span className="text-[10px] text-muted">By {article.author}</span>
                    ) : null}
                    <span className="text-[10px] text-muted">
                      Relevance {(article.relevanceScore * 100).toFixed(0)}%
                    </span>
                  </div>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      {relatedQueries.length > 0 ? (
        <div className="border-t border-line bg-raised/20 px-5 py-3">
          <p className="text-[10px] text-muted">
            Related search terms reported by the source:{" "}
            {relatedQueries.slice(0, 4).join(" · ")}
          </p>
        </div>
      ) : null}
    </div>
  );
}
