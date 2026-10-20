import { DashboardExplorer } from "@/components/dashboard-explorer";

export const dynamic = "force-dynamic";

export default async function HomePage({
  searchParams
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  return (
    <DashboardExplorer
      locationPath="world"
      searchParams={await searchParams}
      basePath="/"
    />
  );
}
