import { apiSuccess, handleApiError } from "@/lib/api";
import { getActiveProviderState } from "@/lib/locations";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const coverage = await getActiveProviderState();
    return apiSuccess(
      {
        data: coverage.providers,
        meta: {
          periods: coverage.periods,
          geographies: coverage.geographies,
          worldwide: coverage.worldwide,
          countries: coverage.countries,
          demoMode: coverage.demoMode
        }
      },
      { cacheSeconds: 60 }
    );
  } catch (error) {
    return handleApiError(error);
  }
}
