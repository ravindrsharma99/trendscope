"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  CircleDot,
  Clock3,
  Database,
  Eye,
  EyeOff,
  FileWarning,
  Globe2,
  ListChecks,
  Loader2,
  LogOut,
  Map,
  Newspaper,
  Play,
  PlugZap,
  RefreshCw,
  Search,
  Server,
  Sparkles,
  Trash2
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { MetricCard } from "@/components/ui/metric-card";
import { cn, formatDateTime, formatRelativeTime, truncate } from "@/lib/utils";

type ProviderRow = {
  key: string;
  name: string;
  description: string;
  enabled: boolean;
  isMock: boolean;
  homepageUrl: string | null;
  coverage: unknown;
  periods: string[];
  geographies: string[];
  lastRunAt: string | null;
  lastSuccessAt: string | null;
  lastError: string | null;
};

type JobRow = {
  id: string;
  type: string;
  status: "QUEUED" | "RUNNING" | "SUCCEEDED" | "FAILED";
  providerKey: string | null;
  triggeredBy: string;
  stats: unknown;
  error: string | null;
  attempts: number;
  maxAttempts: number;
  runAfter: string;
  startedAt: string | null;
  finishedAt: string | null;
  createdAt: string;
};

type ArticleRow = {
  id: string;
  title: string;
  publisher: string;
  canonicalUrl: string;
  fetchedAt: string;
  isHidden: boolean;
  isDemo: boolean;
  _count: { trends: number };
};

type LocationRow = {
  id: string;
  name: string;
  path: string;
  type: string;
  countryCode: string | null;
  isActive: boolean;
  _count: { trends: number };
};

type Snapshot = {
  providers: ProviderRow[];
  jobs: JobRow[];
  articles: ArticleRow[];
  locations: LocationRow[];
  stats: {
    articleCount: number;
    hiddenCount: number;
    trendCount: number;
    locationCount: number;
    lastSuccess: string | null;
  };
  system: Record<string, unknown>;
  generatedAt: string;
};

type Tab = "overview" | "providers" | "jobs" | "articles" | "coverage";

const TABS: { key: Tab; label: string; icon: React.ReactNode }[] = [
  { key: "overview", label: "Overview", icon: <Activity className="h-3.5 w-3.5" /> },
  { key: "providers", label: "Providers", icon: <PlugZap className="h-3.5 w-3.5" /> },
  { key: "jobs", label: "Jobs & errors", icon: <ListChecks className="h-3.5 w-3.5" /> },
  { key: "articles", label: "Articles", icon: <Newspaper className="h-3.5 w-3.5" /> },
  { key: "coverage", label: "Geo coverage", icon: <Map className="h-3.5 w-3.5" /> }
];

function statusVariant(status: JobRow["status"]) {
  switch (status) {
    case "SUCCEEDED":
      return "positive" as const;
    case "FAILED":
      return "negative" as const;
    case "RUNNING":
      return "accent" as const;
    default:
      return "outline" as const;
  }
}

function workerStatus(system: Record<string, unknown>) {
  const raw = system.worker as
    | { status?: string; lastHeartbeatAt?: string; processId?: number }
    | undefined;
  const timestamp = raw?.lastHeartbeatAt;
  const online = Boolean(
    timestamp && Date.now() - new Date(timestamp).getTime() < 2 * 60 * 1000
  );
  return { online, timestamp, processId: raw?.processId };
}

function Switch({
  checked,
  onChange,
  disabled,
  label
}: {
  checked: boolean;
  onChange: () => void;
  disabled?: boolean;
  label: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={onChange}
      disabled={disabled}
      className={cn(
        "focus-ring relative h-5 w-9 shrink-0 rounded-full border transition-colors disabled:opacity-50",
        checked ? "border-accent bg-accent" : "border-line bg-raised"
      )}
    >
      <span
        className={cn(
          "absolute top-0.5 h-3.5 w-3.5 rounded-full bg-panel shadow-sm transition-transform",
          checked ? "translate-x-[18px] bg-accent-ink" : "translate-x-0.5"
        )}
      />
    </button>
  );
}

export function AdminConsole() {
  const router = useRouter();
  const [snapshot, setSnapshot] = useState<Snapshot | null>(null);
  const [tab, setTab] = useState<Tab>("overview");
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [action, setAction] = useState<string | null>(null);
  const [toast, setToast] = useState<{ message: string; kind: "ok" | "error" } | null>(null);
  const [articleQuery, setArticleQuery] = useState("");
  const [locationQuery, setLocationQuery] = useState("");

  const load = useCallback(
    async (quiet = false) => {
      if (!quiet) setRefreshing(true);
      try {
        const response = await fetch("/api/admin/status", { cache: "no-store" });
        if (response.status === 401) {
          router.replace("/admin/login");
          return;
        }
        const payload = (await response.json()) as {
          data?: Snapshot;
          error?: { message?: string };
        };
        if (!response.ok || !payload.data) {
          throw new Error(payload.error?.message ?? "Admin status unavailable.");
        }
        setSnapshot(payload.data);
        setError(null);
      } catch (caught) {
        setError((caught as Error).message);
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [router]
  );

  useEffect(() => {
    load(true);
    const interval = setInterval(() => {
      if (document.visibilityState === "visible") load(true);
    }, 15_000);
    return () => clearInterval(interval);
  }, [load]);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 4500);
    return () => clearTimeout(timer);
  }, [toast]);

  async function postJob(type: "INGEST" | "ARTICLES" | "SUMMARIZE") {
    setAction(type);
    try {
      const response = await fetch("/api/admin/jobs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type })
      });
      const payload = (await response.json()) as {
        data?: { jobId: string; queued: boolean; inline?: boolean; result?: unknown };
        error?: { message?: string };
      };
      if (!response.ok) throw new Error(payload.error?.message ?? "Could not queue job.");
      setToast({
        message: payload.data?.inline
          ? "Job ran inline. Check the job history for results."
          : "Job queued. The background worker will pick it up.",
        kind: "ok"
      });
      await load(true);
    } catch (caught) {
      setToast({ message: (caught as Error).message, kind: "error" });
    } finally {
      setAction(null);
    }
  }

  async function toggleProvider(provider: ProviderRow) {
    if (
      !provider.enabled &&
      !provider.isMock &&
      !window.confirm(
        `Enable "${provider.name}"? Confirm you have reviewed the provider's terms, licensing, and rate limits.`
      )
    ) {
      return;
    }
    setAction(`provider:${provider.key}`);
    try {
      const response = await fetch("/api/admin/providers", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ key: provider.key, enabled: !provider.enabled })
      });
      const payload = (await response.json()) as { error?: { message?: string } };
      if (!response.ok) throw new Error(payload.error?.message ?? "Provider update failed.");
      setToast({
        message: `${provider.name} ${provider.enabled ? "disabled" : "enabled"}.`,
        kind: "ok"
      });
      await load(true);
    } catch (caught) {
      setToast({ message: (caught as Error).message, kind: "error" });
    } finally {
      setAction(null);
    }
  }

  async function updateArticle(article: ArticleRow, actionType: "hide" | "restore" | "delete") {
    if (actionType === "delete" && !window.confirm("Permanently delete this article metadata?")) {
      return;
    }
    setAction(`article:${article.id}`);
    try {
      const response = await fetch(
        actionType === "delete"
          ? `/api/admin/articles/${article.id}`
          : `/api/admin/articles/${article.id}`,
        actionType === "delete"
          ? { method: "DELETE" }
          : {
              method: "PATCH",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ isHidden: actionType === "hide" })
            }
      );
      const payload = (await response.json()) as { error?: { message?: string } };
      if (!response.ok) throw new Error(payload.error?.message ?? "Article update failed.");
      setToast({ message: "Article metadata updated.", kind: "ok" });
      await load(true);
    } catch (caught) {
      setToast({ message: (caught as Error).message, kind: "error" });
    } finally {
      setAction(null);
    }
  }

  async function toggleLocation(location: LocationRow) {
    setAction(`location:${location.id}`);
    try {
      const response = await fetch(`/api/admin/locations/${location.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isActive: !location.isActive })
      });
      const payload = (await response.json()) as { error?: { message?: string } };
      if (!response.ok) throw new Error(payload.error?.message ?? "Location update failed.");
      setToast({
        message: `${location.name} coverage ${location.isActive ? "disabled" : "enabled"}.`,
        kind: "ok"
      });
      await load(true);
    } catch (caught) {
      setToast({ message: (caught as Error).message, kind: "error" });
    } finally {
      setAction(null);
    }
  }

  async function signOut() {
    await fetch("/api/admin/login", { method: "DELETE" });
    router.replace("/admin/login");
    router.refresh();
  }

  if (loading && !snapshot) {
    return (
      <div className="mx-auto max-w-[1480px] px-4 py-10 sm:px-6 lg:px-8">
        <div className="flex items-center gap-2 text-sm text-muted">
          <Loader2 className="h-4 w-4 animate-spin" />
          Loading operations console…
        </div>
      </div>
    );
  }

  if (!snapshot) {
    return (
      <div className="mx-auto max-w-xl px-4 py-20">
        <div className="card p-6 text-center">
          <AlertTriangle className="mx-auto h-6 w-6 text-negative" />
          <h1 className="mt-3 text-lg font-semibold text-ink">Console unavailable</h1>
          <p className="mt-1 text-sm text-muted">{error ?? "Unknown error."}</p>
          <button
            type="button"
            onClick={() => load()}
            className="focus-ring mt-4 inline-flex h-9 items-center gap-2 rounded-lg bg-accent px-4 text-xs font-semibold text-accent-ink"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Retry
          </button>
        </div>
      </div>
    );
  }

  const worker = workerStatus(snapshot.system);
  const lastSuccessAge = snapshot.stats.lastSuccess
    ? Date.now() - new Date(snapshot.stats.lastSuccess).getTime()
    : null;
  const stale = lastSuccessAge !== null && lastSuccessAge > 2 * 60 * 60 * 1000;
  const demoProvider = snapshot.providers.find((provider) => provider.isMock && provider.enabled);
  const failedJobs = snapshot.jobs.filter((job) => job.status === "FAILED");
  const visibleArticles = snapshot.articles.filter((article) => {
    const query = articleQuery.trim().toLowerCase();
    if (!query) return true;
    return (
      article.title.toLowerCase().includes(query) ||
      article.publisher.toLowerCase().includes(query)
    );
  });
  const visibleLocations = snapshot.locations.filter((location) => {
    const query = locationQuery.trim().toLowerCase();
    if (!query) return true;
    return (
      location.name.toLowerCase().includes(query) ||
      location.path.toLowerCase().includes(query)
    );
  });

  return (
    <div className="mx-auto max-w-[1480px] px-4 py-6 sm:px-6 lg:px-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <p className="eyebrow">Operations</p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight text-ink sm:text-3xl">
            Data control room
          </h1>
          <p className="mt-1.5 max-w-2xl text-sm leading-6 text-muted">
            Monitor providers, jobs, freshness, article metadata, and geographic coverage.
            Public page requests never trigger scraping.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => load()}
            disabled={refreshing}
            className="focus-ring inline-flex h-9 items-center gap-1.5 rounded-lg border border-line bg-panel px-3 text-xs font-medium text-muted hover:text-ink disabled:opacity-50"
          >
            <RefreshCw className={cn("h-3.5 w-3.5", refreshing && "animate-spin")} />
            Refresh
          </button>
          <button
            type="button"
            onClick={() => postJob("INGEST")}
            disabled={Boolean(action)}
            className="focus-ring inline-flex h-9 items-center gap-1.5 rounded-lg bg-accent px-3.5 text-xs font-semibold text-accent-ink disabled:opacity-50"
          >
            {action === "INGEST" ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Play className="h-3.5 w-3.5" />
            )}
            Run ingestion
          </button>
          <button
            type="button"
            onClick={signOut}
            className="focus-ring inline-flex h-9 w-9 items-center justify-center rounded-lg border border-line bg-panel text-muted hover:text-ink"
            aria-label="Sign out"
          >
            <LogOut className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {error ? (
        <div className="mt-4 flex items-center gap-2 rounded-xl border border-negative/25 bg-negative/5 px-4 py-2.5 text-xs text-negative">
          <AlertTriangle className="h-3.5 w-3.5" />
          {error}
        </div>
      ) : null}

      {demoProvider ? (
        <div className="mt-4 flex flex-col gap-2 rounded-xl border border-amber-400/30 bg-amber-400/[0.07] px-4 py-2.5 text-xs text-muted sm:flex-row sm:items-center sm:justify-between">
          <span>
            <span className="font-semibold text-ink">Demo provider is active.</span>{" "}
            Every trend it produces is labelled demo data on the public site.
          </span>
          <span className="font-mono text-[10px] text-muted">
            {formatDateTime(snapshot.generatedAt)}
          </span>
        </div>
      ) : null}

      <div className="mt-4 flex gap-1 overflow-x-auto rounded-xl border border-line bg-panel p-1">
        {TABS.map((item) => {
          const count =
            item.key === "jobs"
              ? failedJobs.length
              : item.key === "articles"
                ? snapshot.stats.hiddenCount
                : 0;
          return (
            <button
              key={item.key}
              type="button"
              onClick={() => setTab(item.key)}
              className={cn(
                "focus-ring inline-flex shrink-0 items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-medium transition-colors",
                tab === item.key
                  ? "bg-raised text-ink"
                  : "text-muted hover:text-ink"
              )}
            >
              {item.icon}
              {item.label}
              {count > 0 ? (
                <span
                  className={cn(
                    "ml-0.5 rounded-full px-1.5 py-0.5 text-[9px] font-semibold",
                    item.key === "jobs"
                      ? "bg-negative/15 text-negative"
                      : "bg-amber-400/15 text-amber-700 dark:text-amber-300"
                  )}
                >
                  {count}
                </span>
              ) : null}
            </button>
          );
        })}
      </div>

      {tab === "overview" ? (
        <div className="mt-4 space-y-4">
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5">
            <MetricCard
              label="Trend records"
              value={snapshot.stats.trendCount}
              hint="Across all locations"
              icon={<Database className="h-3.5 w-3.5" />}
              accent
            />
            <MetricCard
              label="Articles"
              value={snapshot.stats.articleCount}
              hint={`${snapshot.stats.hiddenCount} hidden`}
              icon={<Newspaper className="h-3.5 w-3.5" />}
            />
            <MetricCard
              label="Active locations"
              value={snapshot.stats.locationCount}
              hint={`${snapshot.locations.length} total`}
              icon={<Globe2 className="h-3.5 w-3.5" />}
            />
            <MetricCard
              label="Last success"
              value={
                snapshot.stats.lastSuccess
                  ? formatRelativeTime(snapshot.stats.lastSuccess)
                  : "Never"
              }
              hint={stale ? "Stale > 2 hours" : "Within expected freshness"}
              icon={<Clock3 className="h-3.5 w-3.5" />}
            />
            <MetricCard
              label="Worker"
              value={worker.online ? "Online" : "Offline"}
              hint={
                worker.timestamp
                  ? `Heartbeat ${formatRelativeTime(worker.timestamp)}`
                  : "Start npm run worker"
              }
              icon={<Server className="h-3.5 w-3.5" />}
            />
          </div>

          <div className="grid gap-4 lg:grid-cols-[1.15fr_1fr]">
            <div className="card p-4">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="eyebrow">Manual operations</p>
                  <h2 className="mt-1 text-sm font-semibold text-ink">Queue a background job</h2>
                  <p className="mt-1 text-[11px] leading-5 text-muted">
                    Jobs are processed by the separate worker. With{" "}
                    <code className="font-mono">ADMIN_JOB_INLINE=true</code> the admin
                    request runs the job immediately for local demos.
                  </p>
                </div>
              </div>
              <div className="mt-3 grid gap-2 sm:grid-cols-3">
                {[
                  {
                    type: "INGEST" as const,
                    label: "Fetch trends",
                    icon: <RefreshCw className="h-3.5 w-3.5" />,
                    hint: "Providers + snapshots"
                  },
                  {
                    type: "ARTICLES" as const,
                    label: "Refresh articles",
                    icon: <Newspaper className="h-3.5 w-3.5" />,
                    hint: "Content service"
                  },
                  {
                    type: "SUMMARIZE" as const,
                    label: "AI summaries",
                    icon: <Sparkles className="h-3.5 w-3.5" />,
                    hint: "Optional / API key"
                  }
                ].map((job) => (
                  <button
                    key={job.type}
                    type="button"
                    onClick={() => postJob(job.type)}
                    disabled={Boolean(action)}
                    className="focus-ring flex flex-col items-start gap-1 rounded-xl border border-line bg-raised/30 p-3 text-left transition-colors hover:border-accent/30 hover:bg-raised disabled:opacity-50"
                  >
                    <span className="flex items-center gap-1.5 text-xs font-semibold text-ink">
                      {action === job.type ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        job.icon
                      )}
                      {job.label}
                    </span>
                    <span className="text-[10px] text-muted">{job.hint}</span>
                  </button>
                ))}
              </div>
            </div>

            <div className="card p-4">
              <p className="eyebrow">Health checks</p>
              <h2 className="mt-1 text-sm font-semibold text-ink">What needs attention</h2>
              <div className="mt-3 space-y-2">
                {!worker.online ? (
                  <HealthRow
                    tone="warning"
                    title="Background worker is offline"
                    body="Queued jobs will not run. Start `npm run worker` for scheduled ingestion."
                  />
                ) : (
                  <HealthRow
                    tone="ok"
                    title={`Worker heartbeat ${formatRelativeTime(worker.timestamp)}`}
                    body={`Process ${worker.processId ?? "unknown"} is processing queued jobs.`}
                  />
                )}
                {stale ? (
                  <HealthRow
                    tone="warning"
                    title="Provider data is stale"
                    body="The newest successful fetch is older than two hours. Check provider errors and the worker."
                  />
                ) : (
                  <HealthRow
                    tone="ok"
                    title="Provider freshness healthy"
                    body="The latest successful fetch is within the two-hour monitoring threshold."
                  />
                )}
                {failedJobs.length > 0 ? (
                  <HealthRow
                    tone="error"
                    title={`${failedJobs.length} failed job${failedJobs.length === 1 ? "" : "s"}`}
                    body="Open Jobs & errors to inspect the message and retry policy."
                  />
                ) : (
                  <HealthRow
                    tone="ok"
                    title="No failed jobs"
                    body="No failures in the 20 most recent job records."
                  />
                )}
              </div>
            </div>
          </div>

          <div className="card overflow-hidden">
            <div className="flex items-center justify-between gap-3 border-b border-line px-4 py-3">
              <div>
                <p className="eyebrow">Recent activity</p>
                <h2 className="mt-0.5 text-sm font-semibold text-ink">Latest jobs</h2>
              </div>
              <button
                type="button"
                onClick={() => setTab("jobs")}
                className="text-[11px] font-semibold text-ink underline decoration-accent decoration-2 underline-offset-4"
              >
                View all
              </button>
            </div>
            <JobsTable jobs={snapshot.jobs.slice(0, 5)} compact />
          </div>
        </div>
      ) : null}

      {tab === "providers" ? (
        <div className="mt-4 space-y-4">
          <div className="card p-4">
            <p className="eyebrow">Source registry</p>
            <h2 className="mt-1 text-sm font-semibold text-ink">Providers &amp; coverage</h2>
            <p className="mt-1 text-[11px] leading-5 text-muted">
              Enabling a provider does not bypass its terms or rate limits. The demo
              provider is safe for offline development. Confirm licensing before enabling a
              live feed.
            </p>
          </div>
          {snapshot.providers.map((provider) => (
            <div key={provider.key} className="card p-4">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-semibold text-ink">{provider.name}</span>
                    {provider.isMock ? (
                      <Badge variant="demo">Demo</Badge>
                    ) : (
                      <Badge variant="outline">Live opt-in</Badge>
                    )}
                    <Badge variant={provider.enabled ? "positive" : "muted"}>
                      {provider.enabled ? "Enabled" : "Disabled"}
                    </Badge>
                  </div>
                  <p className="mt-1.5 max-w-3xl text-xs leading-5 text-muted">
                    {provider.description}
                  </p>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    <span className="rounded border border-line bg-raised px-1.5 py-0.5 font-mono text-[9px] text-muted">
                      {provider.key}
                    </span>
                    {provider.periods.map((period) => (
                      <span
                        key={period}
                        className="rounded border border-line bg-raised px-1.5 py-0.5 font-mono text-[9px] text-muted"
                      >
                        {period}
                      </span>
                    ))}
                    {provider.geographies.map((level) => (
                      <span
                        key={level}
                        className="rounded border border-line bg-raised px-1.5 py-0.5 font-mono text-[9px] text-muted"
                      >
                        {level}
                      </span>
                    ))}
                  </div>
                  <div className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-[10px] text-muted">
                    <span>Last run: {formatRelativeTime(provider.lastRunAt)}</span>
                    <span>Last success: {formatRelativeTime(provider.lastSuccessAt)}</span>
                  </div>
                  {provider.lastError ? (
                    <div className="mt-3 flex items-start gap-2 rounded-lg border border-negative/20 bg-negative/5 px-3 py-2 text-[10px] leading-4 text-negative">
                      <FileWarning className="mt-0.5 h-3 w-3 shrink-0" />
                      <span className="break-words">{provider.lastError}</span>
                    </div>
                  ) : null}
                </div>
                <div className="flex items-center gap-2 sm:flex-col sm:items-end">
                  <span className="text-[10px] text-muted">{provider.enabled ? "On" : "Off"}</span>
                  <Switch
                    checked={provider.enabled}
                    onChange={() => toggleProvider(provider)}
                    disabled={action === `provider:${provider.key}`}
                    label={`Toggle ${provider.name}`}
                  />
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : null}

      {tab === "jobs" ? (
        <div className="mt-4 space-y-4">
          <div className="card overflow-hidden">
            <div className="flex flex-col gap-2 border-b border-line px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="eyebrow">Ingestion history</p>
                <h2 className="mt-0.5 text-sm font-semibold text-ink">Jobs &amp; errors</h2>
              </div>
              <span className="text-[10px] text-muted">
                Last 20 records · retries use exponential backoff
              </span>
            </div>
            <JobsTable jobs={snapshot.jobs} />
          </div>
        </div>
      ) : null}

      {tab === "articles" ? (
        <div className="mt-4 space-y-3">
          <div className="card flex flex-col gap-3 p-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="relative w-full sm:max-w-xs">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted" />
              <input
                value={articleQuery}
                onChange={(event) => setArticleQuery(event.target.value)}
                placeholder="Filter by title or publisher…"
                className="h-9 w-full rounded-lg border border-line bg-panel pl-9 pr-3 text-xs text-ink outline-none focus:border-accent/60"
              />
            </div>
            <span className="text-[10px] text-muted">
              Showing {visibleArticles.length} recent · {snapshot.stats.articleCount} total ·{" "}
              {snapshot.stats.hiddenCount} hidden
            </span>
          </div>

          <div className="card overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[760px] text-left">
                <thead>
                  <tr className="border-b border-line bg-raised/40 text-[10px] uppercase tracking-[0.12em] text-muted">
                    <th className="px-4 py-2.5 font-semibold">Article</th>
                    <th className="w-32 px-3 py-2.5 font-semibold">Publisher</th>
                    <th className="w-20 px-3 py-2.5 font-semibold">Links</th>
                    <th className="w-28 px-3 py-2.5 font-semibold">Fetched</th>
                    <th className="w-20 px-3 py-2.5 font-semibold">State</th>
                    <th className="w-36 px-3 py-2.5 text-right font-semibold">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {visibleArticles.map((article) => (
                    <tr key={article.id} className="border-b border-line/70 last:border-0">
                      <td className="px-4 py-2.5">
                        <a
                          href={article.canonicalUrl}
                          target="_blank"
                          rel="noreferrer noopener"
                          className="line-clamp-1 text-xs font-medium text-ink underline decoration-accent/50 underline-offset-2"
                        >
                          {article.title}
                        </a>
                        <div className="mt-1 flex items-center gap-1.5">
                          {article.isDemo ? <Badge variant="demo">Demo</Badge> : null}
                          <span className="line-clamp-1 text-[9px] text-muted">
                            {truncate(article.canonicalUrl, 70)}
                          </span>
                        </div>
                      </td>
                      <td className="px-3 py-2.5 text-[11px] text-muted">{article.publisher}</td>
                      <td className="px-3 py-2.5 text-[11px] text-muted">
                        {article._count.trends}
                      </td>
                      <td className="px-3 py-2.5 text-[10px] text-muted">
                        {formatRelativeTime(article.fetchedAt)}
                      </td>
                      <td className="px-3 py-2.5">
                        {article.isHidden ? (
                          <Badge variant="warning">
                            <EyeOff className="h-2.5 w-2.5" />
                            Hidden
                          </Badge>
                        ) : (
                          <Badge variant="positive">
                            <Eye className="h-2.5 w-2.5" />
                            Visible
                          </Badge>
                        )}
                      </td>
                      <td className="px-3 py-2.5">
                        <div className="flex justify-end gap-1">
                          <button
                            type="button"
                            onClick={() =>
                              updateArticle(article, article.isHidden ? "restore" : "hide")
                            }
                            disabled={action === `article:${article.id}`}
                            className="focus-ring rounded-md border border-line p-1.5 text-muted hover:text-ink disabled:opacity-40"
                            title={article.isHidden ? "Restore article" : "Hide article"}
                          >
                            {article.isHidden ? (
                              <Eye className="h-3.5 w-3.5" />
                            ) : (
                              <EyeOff className="h-3.5 w-3.5" />
                            )}
                          </button>
                          <button
                            type="button"
                            onClick={() => updateArticle(article, "delete")}
                            disabled={action === `article:${article.id}`}
                            className="focus-ring rounded-md border border-line p-1.5 text-muted hover:border-negative/30 hover:text-negative disabled:opacity-40"
                            title="Delete article"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {visibleArticles.length === 0 ? (
              <p className="px-4 py-10 text-center text-xs text-muted">No articles match.</p>
            ) : null}
          </div>
          <p className="px-1 text-[10px] text-muted">
            Deleting an article removes stored metadata and its trend links. It does not
            affect the publisher. Hidden articles stay in the database for audit but are
            excluded from public counts.
          </p>
        </div>
      ) : null}

      {tab === "coverage" ? (
        <div className="mt-4 space-y-3">
          <div className="card flex flex-col gap-3 p-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="eyebrow">Location registry</p>
              <h2 className="mt-0.5 text-sm font-semibold text-ink">
                Geographic coverage controls
              </h2>
            </div>
            <div className="relative w-full sm:max-w-xs">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted" />
              <input
                value={locationQuery}
                onChange={(event) => setLocationQuery(event.target.value)}
                placeholder="Filter locations…"
                className="h-9 w-full rounded-lg border border-line bg-panel pl-9 pr-3 text-xs text-ink outline-none focus:border-accent/60"
              />
            </div>
          </div>

          <div className="card overflow-hidden">
            <div className="max-h-[620px] overflow-auto">
              <table className="w-full min-w-[640px] text-left">
                <thead className="sticky top-0 z-10 bg-panel">
                  <tr className="border-b border-line text-[10px] uppercase tracking-[0.12em] text-muted">
                    <th className="px-4 py-2.5 font-semibold">Location</th>
                    <th className="w-24 px-3 py-2.5 font-semibold">Type</th>
                    <th className="w-24 px-3 py-2.5 font-semibold">Trends</th>
                    <th className="w-28 px-3 py-2.5 font-semibold">Country</th>
                    <th className="w-28 px-3 py-2.5 text-right font-semibold">Active</th>
                  </tr>
                </thead>
                <tbody>
                  {visibleLocations.map((location) => (
                    <tr key={location.id} className="border-b border-line/70 last:border-0">
                      <td className="px-4 py-2">
                        <span className="block text-xs font-medium text-ink">{location.name}</span>
                        <span className="font-mono text-[9px] text-muted">{location.path}</span>
                      </td>
                      <td className="px-3 py-2">
                        <Badge variant="outline">{location.type}</Badge>
                      </td>
                      <td className="px-3 py-2 text-[11px] text-muted">
                        {location._count.trends}
                      </td>
                      <td className="px-3 py-2 font-mono text-[10px] text-muted">
                        {location.countryCode ?? "—"}
                      </td>
                      <td className="px-3 py-2">
                        <div className="flex items-center justify-end gap-2">
                          <span className="text-[10px] text-muted">
                            {location.isActive ? "On" : "Off"}
                          </span>
                          <Switch
                            checked={location.isActive}
                            onChange={() => toggleLocation(location)}
                            disabled={action === `location:${location.id}`}
                            label={`Toggle coverage for ${location.name}`}
                          />
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
          <p className="px-1 text-[10px] leading-4 text-muted">
            Disabling a location removes it from public selectors and ingestion location
            lists. Child locations are managed separately. Existing trend history remains
            in the database for audit.
          </p>
        </div>
      ) : null}

      {toast ? (
        <div
          className={cn(
            "fixed bottom-5 right-5 z-50 flex max-w-sm items-start gap-2 rounded-xl border px-4 py-3 text-xs shadow-2xl",
            toast.kind === "ok"
              ? "border-positive/30 bg-panel text-ink"
              : "border-negative/30 bg-panel text-ink"
          )}
          role="status"
        >
          {toast.kind === "ok" ? (
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-positive" />
          ) : (
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-negative" />
          )}
          {toast.message}
        </div>
      ) : null}
    </div>
  );
}

function HealthRow({
  tone,
  title,
  body
}: {
  tone: "ok" | "warning" | "error";
  title: string;
  body: string;
}) {
  return (
    <div className="flex items-start gap-2.5 rounded-lg border border-line bg-raised/30 px-3 py-2.5">
      <CircleDot
        className={cn(
          "mt-0.5 h-3.5 w-3.5 shrink-0",
          tone === "ok" && "text-positive",
          tone === "warning" && "text-amber-500",
          tone === "error" && "text-negative"
        )}
      />
      <div>
        <p className="text-xs font-medium text-ink">{title}</p>
        <p className="mt-0.5 text-[10px] leading-4 text-muted">{body}</p>
      </div>
    </div>
  );
}

function JobsTable({ jobs, compact = false }: { jobs: JobRow[]; compact?: boolean }) {
  if (jobs.length === 0) {
    return <p className="px-4 py-10 text-center text-xs text-muted">No jobs recorded yet.</p>;
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[720px] text-left">
        <thead>
          <tr className="border-b border-line bg-raised/40 text-[10px] uppercase tracking-[0.12em] text-muted">
            <th className="px-4 py-2.5 font-semibold">Type</th>
            <th className="w-24 px-3 py-2.5 font-semibold">Status</th>
            <th className="w-28 px-3 py-2.5 font-semibold">Trigger</th>
            <th className="w-28 px-3 py-2.5 font-semibold">Started</th>
            <th className="w-20 px-3 py-2.5 font-semibold">Attempts</th>
            {!compact ? <th className="px-3 py-2.5 font-semibold">Result / error</th> : null}
          </tr>
        </thead>
        <tbody>
          {jobs.map((job) => (
            <tr key={job.id} className="border-b border-line/70 last:border-0 align-top">
              <td className="px-4 py-2.5">
                <span className="text-xs font-medium text-ink">{job.type}</span>
                <span className="mt-0.5 block font-mono text-[9px] text-muted">
                  {job.providerKey ?? "all providers"}
                </span>
              </td>
              <td className="px-3 py-2.5">
                <Badge variant={statusVariant(job.status)}>{job.status}</Badge>
              </td>
              <td className="px-3 py-2.5 text-[10px] text-muted">{job.triggeredBy}</td>
              <td className="px-3 py-2.5 text-[10px] text-muted">
                {job.startedAt ? formatRelativeTime(job.startedAt) : "—"}
                {job.finishedAt ? (
                  <span className="mt-0.5 block">
                    ran{" "}
                    {Math.max(
                      1,
                      Math.round(
                        (new Date(job.finishedAt).getTime() -
                          new Date(job.startedAt ?? job.finishedAt).getTime()) /
                          1000
                      )
                    )}
                    s
                  </span>
                ) : null}
              </td>
              <td className="px-3 py-2.5 font-mono text-[10px] text-muted">
                {job.attempts}/{job.maxAttempts}
              </td>
              {!compact ? (
                <td className="max-w-md px-3 py-2.5">
                  {job.error ? (
                    <p className="line-clamp-2 text-[10px] leading-4 text-negative">{job.error}</p>
                  ) : job.stats ? (
                    <p className="line-clamp-2 font-mono text-[9px] leading-4 text-muted">
                      {truncate(JSON.stringify(job.stats), 160)}
                    </p>
                  ) : (
                    <span className="text-[10px] text-muted">—</span>
                  )}
                </td>
              ) : null}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
