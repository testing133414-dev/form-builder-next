import { defineConfig, devices } from "@playwright/test";

export default defineConfig({
  testDir: "./e2e",
  timeout: 30_000,
  expect: { timeout: 10_000 },
  use: {
    baseURL: "http://localhost:3000",
    trace: "on-first-retry",
  },
  webServer: [
    {
      command: "pnpm --filter @formcraft/api dev",
      url: "http://localhost:4000/api/healthz",
      reuseExistingServer: true,
      timeout: 120_000,
    },
    {
      command: "set NEXT_PUBLIC_PLAYWRIGHT=1 && pnpm --filter web dev",
      url: "http://localhost:3000",
      reuseExistingServer: true,
      timeout: 120_000,
    },
  ],
  projects: [
    {
      name: "chromium",
      use: { ...devices["Desktop Chrome"] },
    },
  ],
});
