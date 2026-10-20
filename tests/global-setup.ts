import { execSync } from "node:child_process";
import { config } from "dotenv";
import path from "node:path";

export default function setup() {
  config({ path: path.resolve(__dirname, "../.env.test") });
  if (!process.env.DATABASE_URL?.includes("trendscope_test")) {
    throw new Error("Refusing to reset a database that is not named trendscope_test.");
  }
  console.info("[test] resetting integration test database…");
  execSync("npx prisma db push --force-reset --skip-generate", {
    cwd: path.resolve(__dirname, ".."),
    stdio: "inherit",
    env: process.env
  });
}
