import "dotenv/config";
import { prisma } from "../src/lib/db";
import { enqueueJob, processJob } from "../src/lib/jobs";

async function main() {
  const job = await enqueueJob({ type: "SUMMARIZE", triggeredBy: "cli" });
  const result = await processJob(job.id);
  console.info(JSON.stringify(result, null, 2));
  if (result.status !== "SUCCEEDED") process.exitCode = 1;
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
