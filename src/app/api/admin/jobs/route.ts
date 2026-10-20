import { NextRequest } from "next/server";
import { z } from "zod";
import { apiError, apiSuccess, handleApiError } from "@/lib/api";
import { isAdminRequest } from "@/lib/auth";
import { enqueueJob, isJobType, processJob } from "@/lib/jobs";

const schema = z.object({
  type: z.string().optional().default("INGEST"),
  providerKey: z.string().trim().max(80).optional().nullable()
});

export async function POST(request: NextRequest) {
  if (!isAdminRequest(request)) {
    return apiError("UNAUTHORIZED", "Sign in to the admin area first.", 401);
  }
  try {
    const parsed = schema.parse(await request.json().catch(() => ({})));
    if (!isJobType(parsed.type)) {
      return apiError("INVALID_JOB_TYPE", "Unknown job type.", 422);
    }
    const job = await enqueueJob({
      type: parsed.type,
      providerKey: parsed.providerKey ?? null,
      triggeredBy: "admin"
    });

    if (process.env.ADMIN_JOB_INLINE === "true") {
      const result = await processJob(job.id);
      return apiSuccess(
        { jobId: job.id, queued: true, inline: true, result },
        { status: 202 }
      );
    }

    return apiSuccess(
      {
        jobId: job.id,
        queued: true,
        inline: false,
        message: "Job queued. Start `npm run worker` to process background jobs."
      },
      { status: 202 }
    );
  } catch (error) {
    return handleApiError(error);
  }
}
