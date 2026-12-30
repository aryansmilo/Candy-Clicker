import { defineConfig } from "@playwright/test";
export default defineConfig({
  testDir: "e2e",
  globalSetup: "./e2e/setup.ts",
  timeout: 75000,
  workers: 2,
  expect: { timeout: 6000 },
  use: {
    baseURL: "https://shop.test",
    channel: process.env.PW_CHANNEL || "chrome",
    viewport: { width: 1813, height: 868 },
    screenshot: "only-on-failure",
    trace: "retain-on-failure",
  },
});
