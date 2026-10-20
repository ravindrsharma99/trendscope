import { defineConfig } from "vitest/config";
import { readFileSync } from "node:fs";
import { parse } from "dotenv";
import path from "node:path";

const testEnv = parse(readFileSync(path.resolve(__dirname, ".env.test")));

export default defineConfig({
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "src")
    }
  },
  test: {
    environment: "node",
    globals: true,
    env: Object.fromEntries(
      Object.entries(testEnv).map(([key, value]) => [key, value ?? ""])
    ),
    globalSetup: ["./tests/global-setup.ts"],
    fileParallelism: false,
    sequence: { concurrent: false },
    testTimeout: 30_000,
    hookTimeout: 30_000
  }
});
