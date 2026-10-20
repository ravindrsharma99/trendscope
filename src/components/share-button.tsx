"use client";

import { useState } from "react";
import { Check, Share2 } from "lucide-react";

export function ShareButton({ title }: { title: string }) {
  const [copied, setCopied] = useState(false);

  async function share() {
    const url = window.location.href;
    try {
      if (navigator.share) {
        await navigator.share({ title: `${title} · TrendScope`, url });
        return;
      }
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // User dismissed the share sheet or clipboard access was denied.
    }
  }

  return (
    <button
      type="button"
      onClick={share}
      className="focus-ring inline-flex h-9 items-center gap-2 rounded-lg border border-line bg-panel px-3 text-xs font-medium text-muted transition-colors hover:text-ink"
    >
      {copied ? <Check className="h-3.5 w-3.5 text-positive" /> : <Share2 className="h-3.5 w-3.5" />}
      {copied ? "Link copied" : "Share"}
    </button>
  );
}
