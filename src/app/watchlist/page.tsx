import type { Metadata } from "next";
import { WatchlistView } from "@/components/watchlist/watchlist-view";

export const metadata: Metadata = {
  title: "Saved signals",
  description:
    "Review saved trending topics and compare their source-reported interest, momentum, and coverage side by side.",
  alternates: { canonical: "/watchlist" }
};

export default function WatchlistPage() {
  return <WatchlistView />;
}
