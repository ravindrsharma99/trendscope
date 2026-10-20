"use client";

import { useCallback, useEffect, useState } from "react";
import {
  readWatchlist,
  toggleSavedTrend,
  WATCHLIST_EVENT,
  writeWatchlist,
  type SavedTrend,
  type WatchableTrend
} from "@/lib/watchlist";

export function useWatchlist() {
  const [items, setItems] = useState<SavedTrend[]>([]);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    const sync = () => setItems(readWatchlist());
    sync();
    setMounted(true);
    window.addEventListener("storage", sync);
    window.addEventListener(WATCHLIST_EVENT, sync);
    return () => {
      window.removeEventListener("storage", sync);
      window.removeEventListener(WATCHLIST_EVENT, sync);
    };
  }, []);

  const toggle = useCallback((trend: WatchableTrend) => {
    const next = toggleSavedTrend(readWatchlist(), trend);
    writeWatchlist(next);
    setItems(next);
  }, []);

  const remove = useCallback((id: string) => {
    const next = readWatchlist().filter((item) => item.id !== id);
    writeWatchlist(next);
    setItems(next);
  }, []);

  const clear = useCallback(() => {
    writeWatchlist([]);
    setItems([]);
  }, []);

  const isSaved = useCallback(
    (id: string) => items.some((item) => item.id === id),
    [items]
  );

  return { items, mounted, toggle, remove, clear, isSaved };
}
