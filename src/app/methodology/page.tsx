import type { Metadata } from "next";
import Link from "next/link";
import {
  Activity,
  Bot,
  Bookmark,
  CheckCircle2,
  Database,
  FileCheck2,
  FlaskConical,
  Globe2,
  LockKeyhole,
  Newspaper,
  Scale,
  ShieldCheck,
  Sparkles
} from "lucide-react";
import { Badge } from "@/components/ui/badge";

export const metadata: Metadata = {
  title: "Methodology & data transparency",
  description:
    "How TrendScope sources trends, labels demo data, limits geographic claims, handles articles, and uses AI."
};

const sections = [
  { id: "principles", label: "Principles" },
  { id: "demo", label: "Demo mode" },
  { id: "sources", label: "Sources & coverage" },
  { id: "ranking", label: "Ranking & windows" },
  { id: "workspace", label: "Watchlist & compare" },
  { id: "articles", label: "Articles" },
  { id: "ai", label: "AI summaries" },
  { id: "copyright", label: "Copyright" },
  { id: "operations", label: "Operations" }
];

export default function MethodologyPage() {
  return (
    <div className="mx-auto max-w-[1180px] px-4 py-8 sm:px-6 lg:px-8">
      <div className="grid gap-10 lg:grid-cols-[220px_minmax(0,1fr)]">
        <aside className="hidden lg:block">
          <div className="sticky top-24">
            <p className="eyebrow">On this page</p>
            <nav className="mt-3 flex flex-col gap-1 border-l border-line">
              {sections.map((section) => (
                <a
                  key={section.id}
                  href={`#${section.id}`}
                  className="border-l border-transparent px-3 py-1.5 text-xs text-muted transition-colors hover:border-accent hover:text-ink"
                >
                  {section.label}
                </a>
              ))}
            </nav>
            <div className="mt-6 rounded-xl border border-line bg-panel p-3 text-[11px] leading-5 text-muted">
              <p className="font-semibold text-ink">Transparency first</p>
              <p className="mt-1">
                If a source does not provide a metric, TrendScope leaves it blank. The
                product never manufactures interest, growth, or city rankings.
              </p>
            </div>
          </div>
        </aside>

        <div>
          <p className="eyebrow">Data transparency</p>
          <h1 className="mt-2 max-w-3xl text-3xl font-semibold leading-tight tracking-[-0.035em] text-ink sm:text-4xl">
            How TrendScope builds a trend, and where it stops.
          </h1>
          <p className="mt-4 max-w-3xl text-sm leading-7 text-muted">
            TrendScope is a discovery layer, not an oracle. Every ranking carries a source.
            Every unsupported claim is omitted. Demo data is labelled at the point of use,
            not buried in a settings screen.
          </p>

          <div className="mt-6 flex flex-wrap gap-2">
            <Badge variant="accent">
              <ShieldCheck className="h-2.5 w-2.5" />
              Source-attributed
            </Badge>
            <Badge variant="outline">No private API scraping</Badge>
            <Badge variant="outline">No fabricated geography</Badge>
            <Badge variant="outline">No full-text republication</Badge>
          </div>

          <section id="principles" className="mt-12 scroll-mt-24">
            <SectionTitle icon={<Scale className="h-4 w-4" />} eyebrow="01" title="Operating principles" />
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              {[
                {
                  title: "Evidence before explanation",
                  body: "Summaries are grounded in retrieved article metadata. If the sources do not explain a trend, the interface says so."
                },
                {
                  title: "Limits are part of the product",
                  body: "Unsupported metrics display an em dash, disabled time windows, or a coverage note instead of an estimate."
                },
                {
                  title: "Geography is not inferred",
                  body: "State and city pages appear only when a provider actually reports that level. Google Trends RSS is country-level only."
                },
                {
                  title: "Demo data is explicit",
                  body: "The mock provider is deterministic, non-deceptive sample data. A demo badge appears on every trend and summary it produces."
                }
              ].map((item) => (
                <div key={item.title} className="rounded-xl border border-line bg-panel p-4">
                  <p className="flex items-center gap-2 text-sm font-semibold text-ink">
                    <CheckCircle2 className="h-3.5 w-3.5 text-accent" />
                    {item.title}
                  </p>
                  <p className="mt-1.5 text-xs leading-6 text-muted">{item.body}</p>
                </div>
              ))}
            </div>
          </section>

          <section id="demo" className="mt-12 scroll-mt-24">
            <SectionTitle icon={<FlaskConical className="h-4 w-4" />} eyebrow="02" title="Demo mode" />
            <div className="mt-4 rounded-xl border border-amber-400/30 bg-amber-400/[0.07] p-5">
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant="demo">Demo dataset</Badge>
                <span className="text-xs font-medium text-ink">Enabled by default for local evaluation</span>
              </div>
              <div className="mt-3 grid gap-4 text-xs leading-6 text-muted md:grid-cols-2">
                <div>
                  <p className="font-semibold text-ink">What it is</p>
                  <p className="mt-1">
                    A deterministic mock provider seeded into PostgreSQL. It generates 88
                    topics across 27 locations, along with sample articles and 30 days of
                    synthetic snapshots. The data is intentionally labelled “Demo”.
                  </p>
                </div>
                <div>
                  <p className="font-semibold text-ink">What it is not</p>
                  <p className="mt-1">
                    It is not real search volume, real news, or evidence of a real-world
                    event. Growth figures are simulated. Sample article URLs point to
                    example.com and do not reproduce publisher content.
                  </p>
                </div>
              </div>
              <p className="mt-4 rounded-lg border border-amber-400/20 bg-panel/60 px-3 py-2 text-[11px] leading-5 text-muted">
                Disable the demo provider in the admin area after connecting an authorised
                live source. Seed data can remain for development, but should not be mixed
                with production reporting.
              </p>
            </div>
          </section>

          <section id="sources" className="mt-12 scroll-mt-24">
            <SectionTitle icon={<Database className="h-4 w-4" />} eyebrow="03" title="Sources, coverage & freshness" />
            <div className="mt-4 space-y-3">
              <SourceRow
                title="Demo dataset (mock)"
                badge="Demo"
                body="Local deterministic provider. Supports world, country, state, and city levels plus all time windows so the full UI and API can be tested offline. Always labelled."
              />
              <SourceRow
                title="Google Trends – Trending now RSS"
                badge="Live · opt-in"
                body="A public country-level RSS feed. It can provide a current trend title, approximate traffic, and headline metadata. It does not provide normalized 0–100 interest history, growth percentages, states, or cities. Disabled by default and subject to Google's terms."
              />
              <SourceRow
                title="News RSS / licensed feeds"
                badge="Live · opt-in"
                body="The Python content service can discover headlines from permitted RSS feeds and extract article metadata. Each publisher's robots.txt, terms, rate limits, and licensing are respected. Full text is stored only with explicit permission."
              />
            </div>
            <div className="mt-4 rounded-xl border border-line bg-panel p-4">
              <p className="flex items-center gap-2 text-xs font-semibold text-ink">
                <Globe2 className="h-3.5 w-3.5 text-accent" />
                Geographic coverage rules
              </p>
              <ul className="mt-2 grid gap-2 text-xs leading-6 text-muted sm:grid-cols-2">
                <li>World views only include topics reported at world scope.</li>
                <li>Country pages require country-level provider coverage.</li>
                <li>State and city pages appear only with explicit provider support.</li>
                <li>Changing provider coverage disables unsupported drill-downs.</li>
              </ul>
            </div>
          </section>

          <section id="ranking" className="mt-12 scroll-mt-24">
            <SectionTitle icon={<Activity className="h-4 w-4" />} eyebrow="04" title="Ranking & time windows" />
            <div className="mt-4 grid gap-3 text-xs leading-6 text-muted sm:grid-cols-2">
              <div className="rounded-xl border border-line bg-panel p-4">
                <p className="font-semibold text-ink">Ranking</p>
                <p className="mt-1">
                  Topics are ordered by source-reported relative interest (descending),
                  then last detection time. Google Trends RSS publishes approximate traffic
                  rather than normalized interest, so that value is shown as a source metric
                  and is not placed on a 0–100 scale.
                </p>
              </div>
              <div className="rounded-xl border border-line bg-panel p-4">
                <p className="font-semibold text-ink">Windows</p>
                <p className="mt-1">
                  In this MVP, the 4h, 24h, 7d, and 30d filters select topics by their last
                  detection timestamp. Historical interest charts come from stored
                  snapshots. A source that only exposes a current feed may have an empty
                  older window; the UI disables windows the provider cannot support.
                </p>
              </div>
              <div className="rounded-xl border border-line bg-panel p-4">
                <p className="font-semibold text-ink">Growth</p>
                <p className="mt-1">
                  Growth is displayed only when the provider supplies it. TrendScope does
                  not derive a percentage from two unrelated rankings or infer causation
                  from a rising line.
                </p>
              </div>
              <div className="rounded-xl border border-line bg-panel p-4">
                <p className="font-semibold text-ink">Freshness</p>
                <p className="mt-1">
                  Each record stores provider, retrieval time, first detection, last
                  detection, and source identifier. Stale data is visible in the admin
                  monitoring view rather than silently presented as live.
                </p>
              </div>
            </div>
          </section>

          <section id="workspace" className="mt-12 scroll-mt-24">
            <SectionTitle
              icon={<Bookmark className="h-4 w-4" />}
              eyebrow="05"
              title="Watchlist, comparison & momentum"
            />
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <div className="rounded-xl border border-line bg-panel p-4">
                <p className="font-semibold text-ink">Local watchlist</p>
                <p className="mt-1 text-xs leading-6 text-muted">
                  Saved signals are stored in this browser using local storage. They are
                  not tied to an account, are not uploaded to the server, and do not sync
                  across devices. Clearing browser data or using “Clear all” removes them.
                </p>
              </div>
              <div className="rounded-xl border border-line bg-panel p-4">
                <p className="font-semibold text-ink">Side-by-side comparison</p>
                <p className="mt-1 text-xs leading-6 text-muted">
                  Two to four saved signals can be aligned on a shared timeline. The
                  comparison uses only stored source snapshots and supplied metrics. A
                  missing point remains a gap; TrendScope does not interpolate a value to
                  make a line look complete.
                </p>
              </div>
              <div className="rounded-xl border border-line bg-panel p-4 sm:col-span-2">
                <p className="font-semibold text-ink">Momentum labels</p>
                <p className="mt-1 text-xs leading-6 text-muted">
                  Momentum is a reading of source-reported growth, not a forecast.
                  “Breakout” means growth of 50% or more, “Rising” 10–50%, “Steady”
                  -10–10%, and “Cooling” -10% or lower. When growth is absent, a topic is
                  “New” only if it was first detected within 48 hours; otherwise it is
                  “Unrated”. Unsupported values are never estimated.
                </p>
                <div className="mt-3 flex flex-wrap gap-2 text-[10px] text-muted">
                  <span className="rounded-full border border-positive/25 bg-positive/10 px-2 py-0.5">Breakout ≥ 50%</span>
                  <span className="rounded-full border border-accent/30 bg-accent/10 px-2 py-0.5">Rising 10–50%</span>
                  <span className="rounded-full border border-line bg-raised px-2 py-0.5">Steady -10–10%</span>
                  <span className="rounded-full border border-negative/25 bg-negative/10 px-2 py-0.5">Cooling ≤ -10%</span>
                  <span className="rounded-full border border-amber-400/25 bg-amber-400/10 px-2 py-0.5">New &lt; 48h, no growth</span>
                </div>
              </div>
            </div>
          </section>

          <section id="articles" className="mt-12 scroll-mt-24">
            <SectionTitle icon={<Newspaper className="h-4 w-4" />} eyebrow="06" title="Article ingestion & deduplication" />
            <div className="mt-4 rounded-xl border border-line bg-panel p-4">
              <ol className="grid gap-3 text-xs leading-6 text-muted sm:grid-cols-2">
                {[
                  "Discover permitted headlines through RSS or licensed APIs.",
                  "Respect robots.txt, terms, rate limits, and publisher licensing.",
                  "Extract title, author, date, publisher, canonical URL, and permitted text.",
                  "Clean navigation, ads, cookie banners, and unrelated boilerplate.",
                  "Match to a topic with a relevance score.",
                  "Deduplicate by canonical URL and content hash.",
                  "Store short summaries and source links, not full copyrighted text.",
                  "Refresh periodically in the background worker."
                ].map((step, index) => (
                  <li key={step} className="flex gap-2.5">
                    <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-line bg-raised font-mono text-[9px] text-muted">
                      {String(index + 1).padStart(2, "0")}
                    </span>
                    {step}
                  </li>
                ))}
              </ol>
            </div>
          </section>

          <section id="ai" className="mt-12 scroll-mt-24">
            <SectionTitle icon={<Bot className="h-4 w-4" />} eyebrow="07" title="AI summaries" />
            <div className="mt-4 rounded-xl border border-line bg-panel p-5">
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant="outline">
                  <Sparkles className="h-2.5 w-2.5" />
                  Optional module
                </Badge>
                <span className="text-xs text-muted">Uses a provider interface — switchable or disabled</span>
              </div>
              <div className="mt-3 grid gap-4 text-xs leading-6 text-muted sm:grid-cols-2">
                <div>
                  <p className="font-semibold text-ink">Allowed behaviour</p>
                  <ul className="mt-1 space-y-1.5">
                    <li>Explain what a topic refers to, using cited source metadata.</li>
                    <li>Summarise what the retrieved sources say and where they disagree.</li>
                    <li>State uncertainty when sources do not establish a cause.</li>
                    <li>List related keywords that appear in the sources.</li>
                  </ul>
                </div>
                <div>
                  <p className="font-semibold text-ink">Prohibited behaviour</p>
                  <ul className="mt-1 space-y-1.5">
                    <li>Inventing a reason, event, statistic, or quote.</li>
                    <li>Presenting correlation as causation.</li>
                    <li>Claiming city-level activity without city-level data.</li>
                    <li>Generating a summary with no retrievable sources.</li>
                  </ul>
                </div>
              </div>
              <p className="mt-4 rounded-lg bg-raised/50 px-3 py-2 text-[11px] leading-5 text-muted">
                The shipped configuration has AI disabled. Demo insights are clearly
                labelled editorial samples, not AI output. When enabled, each insight stores
                the provider, model, generation time, and cited article IDs.
              </p>
            </div>
          </section>

          <section id="copyright" className="mt-12 scroll-mt-24">
            <SectionTitle icon={<FileCheck2 className="h-4 w-4" />} eyebrow="08" title="Copyright, licensing & retention" />
            <div className="mt-4 rounded-xl border border-line bg-panel p-4 text-xs leading-6 text-muted">
              <p className="text-sm font-semibold text-ink">Short attribution, never a copy.</p>
              <p className="mt-2">
                TrendScope displays article headlines, publisher, author, publication date,
                a short factual summary, and a link to the original source. Full article
                text is stored only when explicit permission or a licence allows it
                (<code className="rounded bg-raised px-1 py-0.5 font-mono text-[10px]">STORE_FULL_ARTICLE_TEXT=true</code>).
                By default, extracted text is discarded after summarisation.
              </p>
              <p className="mt-2">
                The content service checks robots restrictions, blocks private network
                targets, applies timeouts and response-size limits, and never bypasses
                anti-bot controls. Publisher requests are cached and rate-limited. Contact
                the operator to request removal of a source.
              </p>
            </div>
          </section>

          <section id="operations" className="mt-12 scroll-mt-24">
            <SectionTitle icon={<LockKeyhole className="h-4 w-4" />} eyebrow="09" title="Operations & monitoring" />
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <div className="rounded-xl border border-line bg-panel p-4">
                <p className="flex items-center gap-2 text-xs font-semibold text-ink">
                  <Database className="h-3.5 w-3.5 text-accent" />
                  Background jobs
                </p>
                <p className="mt-1.5 text-xs leading-6 text-muted">
                  A separate worker fetches providers on a schedule, writes snapshots,
                  discovers articles, retries failures with exponential backoff, and writes
                  job history. Expensive work never runs during a normal page request.
                </p>
              </div>
              <div className="rounded-xl border border-line bg-panel p-4">
                <p className="flex items-center gap-2 text-xs font-semibold text-ink">
                  <ShieldCheck className="h-3.5 w-3.5 text-accent" />
                  Admin surface
                </p>
                <p className="mt-1.5 text-xs leading-6 text-muted">
                  Provider health, errors, job history, stale data, article moderation, and
                  geographic coverage controls live behind a signed, HTTP-only admin
                  session. API rate limits and validated inputs protect public routes.
                </p>
              </div>
            </div>
          </section>

          <div className="mt-12 flex flex-col gap-3 rounded-2xl border border-accent/25 bg-accent/[0.06] p-5 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-sm font-semibold text-ink">Ready to connect a real source?</p>
              <p className="mt-1 text-xs text-muted">
                The provider interface and ingestion worker are documented in the README.
              </p>
            </div>
            <Link
              href="/admin"
              className="focus-ring inline-flex h-9 shrink-0 items-center rounded-lg bg-accent px-4 text-xs font-semibold text-accent-ink"
            >
              Open admin
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}

function SectionTitle({
  icon,
  eyebrow,
  title
}: {
  icon: React.ReactNode;
  eyebrow: string;
  title: string;
}) {
  return (
    <div className="flex items-center gap-3">
      <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-line bg-panel text-accent">
        {icon}
      </span>
      <div>
        <p className="eyebrow">{eyebrow}</p>
        <h2 className="text-lg font-semibold tracking-tight text-ink">{title}</h2>
      </div>
    </div>
  );
}

function SourceRow({
  title,
  badge,
  body
}: {
  title: string;
  badge: string;
  body: string;
}) {
  return (
    <div className="rounded-xl border border-line bg-panel p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm font-semibold text-ink">{title}</p>
        <Badge variant={badge === "Demo" ? "demo" : "outline"}>{badge}</Badge>
      </div>
      <p className="mt-1.5 text-xs leading-6 text-muted">{body}</p>
    </div>
  );
}
