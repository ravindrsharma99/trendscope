"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { KeyRound, Loader2, LockKeyhole, ShieldCheck } from "lucide-react";

export default function AdminLoginPage() {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const response = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password })
      });
      const payload = (await response.json()) as {
        error?: { message?: string };
      };
      if (!response.ok) {
        setError(payload.error?.message ?? "Could not sign in.");
        return;
      }
      router.replace("/admin");
      router.refresh();
    } catch {
      setError("The admin service is unreachable. Check the server logs.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto flex min-h-[72vh] max-w-md flex-col justify-center px-4 py-10">
      <div className="card p-6 sm:p-8">
        <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-accent text-accent-ink shadow-glow">
          <LockKeyhole className="h-5 w-5" />
        </span>
        <p className="eyebrow mt-5">Restricted area</p>
        <h1 className="mt-1 text-2xl font-semibold tracking-tight text-ink">
          Operator sign-in
        </h1>
        <p className="mt-2 text-sm leading-6 text-muted">
          Monitor ingestion, moderate article metadata, and control provider coverage.
          Public trend pages never expose these controls.
        </p>

        <form onSubmit={submit} className="mt-6 space-y-4">
          <label className="grid gap-1.5">
            <span className="text-[11px] font-semibold uppercase tracking-[0.12em] text-muted">
              Admin password
            </span>
            <div className="input-shell flex h-10 items-center px-3 focus-within:border-accent/60">
              <KeyRound className="h-4 w-4 text-muted" />
              <input
                type="password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                autoComplete="current-password"
                required
                placeholder="Enter ADMIN_PASSWORD"
                className="h-full w-full bg-transparent px-2 text-sm text-ink outline-none placeholder:text-muted/60"
              />
            </div>
          </label>

          {error ? (
            <p className="rounded-lg border border-negative/25 bg-negative/5 px-3 py-2 text-xs text-negative">
              {error}
            </p>
          ) : null}

          <button
            type="submit"
            disabled={loading || !password}
            className="focus-ring inline-flex h-10 w-full items-center justify-center gap-2 rounded-lg bg-accent text-sm font-semibold text-accent-ink transition-opacity disabled:cursor-not-allowed disabled:opacity-50"
          >
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <ShieldCheck className="h-4 w-4" />}
            {loading ? "Signing in…" : "Enter admin"}
          </button>
        </form>

        <div className="mt-5 rounded-lg border border-line bg-raised/50 px-3 py-2.5 text-[10px] leading-4 text-muted">
          Password and session secret are configured through{" "}
          <code className="font-mono text-ink">ADMIN_PASSWORD</code> and{" "}
          <code className="font-mono text-ink">ADMIN_SESSION_SECRET</code>. Sessions are
          HTTP-only and expire after eight hours.
        </div>
      </div>
    </div>
  );
}
