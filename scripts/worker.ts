import "dotenv/config";
import cron from "node-cron";
import { prisma } from "../src/lib/db";
import { enqueueJob, processQueuedJobs } from "../src/lib/jobs";

const pollMs = Math.max(2_000, Number(process.env.WORKER_POLL_MS ?? "5000"));
let processing = false;
let shuttingDown = false;

async function heartbeat(status = "online") {
  await prisma.systemStatus.upsert({
    where: { key: "worker" },
    create: {
      key: "worker",
      value: {
        status,
        lastHeartbeatAt: new Date().toISOString(),
        processId: process.pid,
        pollMs
      }
    },
    update: {
      value: {
        status,
        lastHeartbeatAt: new Date().toISOString(),
        processId: process.pid,
        pollMs
      }
    }
  });
}

async function tick() {
  if (processing || shuttingDown) return;
  processing = true;
  try {
    const results = await processQueuedJobs(2);
    if (results.length > 0) {
      console.info("[worker] processed", results.length, "job(s)");
      await heartbeat("online");
    }
  } catch (error) {
    console.error("[worker] polling error", error);
    await heartbeat("degraded").catch(() => undefined);
  } finally {
    processing = false;
  }
}

async function schedule(type: "INGEST" | "ARTICLES" | "SUMMARIZE", label: string) {
  if (shuttingDown) return;
  const existing = await prisma.ingestionJob.findFirst({
    where: { type, status: { in: ["QUEUED", "RUNNING"] } }
  });
  if (existing) {
    console.info(`[worker] skipped ${label}; a ${type} job is already pending.`);
    return;
  }
  const job = await enqueueJob({ type, triggeredBy: "scheduler" });
  console.info(`[worker] scheduled ${label} (${job.id})`);
}

async function main() {
  await heartbeat("online");
  console.info("[worker] TrendScope worker started", {
    processId: process.pid,
    pollMs,
    ingestCron: process.env.INGEST_CRON ?? "*/30 * * * *"
  });

  const ingestCron = process.env.INGEST_CRON ?? "*/30 * * * *";
  const articleCron = process.env.ARTICLE_REFRESH_CRON ?? "15 */6 * * *";
  const summaryCron = process.env.SUMMARY_CRON ?? "45 */12 * * *";

  if (!cron.validate(ingestCron)) {
    throw new Error(`Invalid INGEST_CRON: ${ingestCron}`);
  }
  if (!cron.validate(articleCron)) {
    throw new Error(`Invalid ARTICLE_REFRESH_CRON: ${articleCron}`);
  }

  cron.schedule(ingestCron, () => {
    schedule("INGEST", "trend ingestion").catch((error) =>
      console.error("[worker] ingest scheduling failed", error)
    );
  });

  if (process.env.CONTENT_SERVICE_ENABLED === "true") {
    cron.schedule(articleCron, () => {
      schedule("ARTICLES", "article refresh").catch((error) =>
        console.error("[worker] article scheduling failed", error)
      );
    });
  }

  if (process.env.AI_ENABLED === "true" && process.env.AI_API_KEY) {
    cron.schedule(summaryCron, () => {
      schedule("SUMMARIZE", "AI summarisation").catch((error) =>
        console.error("[worker] summary scheduling failed", error)
      );
    });
  }

  if (process.env.RUN_INGEST_ON_START === "true") {
    await enqueueJob({ type: "INGEST", triggeredBy: "worker-start" });
  }

  const poll = setInterval(() => {
    tick().catch((error) => console.error("[worker] tick failed", error));
  }, pollMs);
  poll.unref();

  const beat = setInterval(() => {
    heartbeat().catch((error) => console.error("[worker] heartbeat failed", error));
  }, 30_000);
  beat.unref();

  await tick();
}

async function shutdown(signal: string) {
  shuttingDown = true;
  console.info(`[worker] received ${signal}; shutting down…`);
  await heartbeat("offline").catch(() => undefined);
  await prisma.$disconnect();
  process.exit(0);
}

process.on("SIGINT", () => void shutdown("SIGINT"));
process.on("SIGTERM", () => void shutdown("SIGTERM"));

main().catch(async (error) => {
  console.error("[worker] fatal", error);
  await heartbeat("offline").catch(() => undefined);
  await prisma.$disconnect();
  process.exit(1);
});
