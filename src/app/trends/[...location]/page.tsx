import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { DashboardExplorer } from "@/components/dashboard-explorer";
import { resolveLocation } from "@/lib/locations";

export const dynamic = "force-dynamic";

type PageProps = {
  params: Promise<{ location: string[] }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const resolved = await params;
  const path = resolved.location.join("/");
  const location = await resolveLocation(path);
  if (!location) return { title: "Location not found" };
  return {
    title:
      location.path === "world"
        ? "Global trending searches"
        : `Trending in ${location.name}`,
    description: `Explore trending topics in ${location.name} with related news, transparent sources, and explicit coverage limits.`,
    alternates: { canonical: `/trends/${location.path}` }
  };
}

export default async function LocationDashboardPage({ params, searchParams }: PageProps) {
  const resolvedParams = await params;
  if (resolvedParams.location.length > 3) notFound();
  const path = resolvedParams.location.map((segment) => decodeURIComponent(segment)).join("/");
  return <DashboardExplorer locationPath={path} searchParams={await searchParams} />;
}
