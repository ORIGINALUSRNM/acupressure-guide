import { defineConfig } from "@playwright/test";
export default defineConfig({
  testMatch: "**/*.spec.ts",
  workers: 1,
  use: {
    baseURL: process.env.TEST_URL || "http://127.0.0.1:3000",
    launchOptions: { args: ["--enable-unsafe-swiftshader"] },
    viewport: { width: 1366, height: 850 },
  },
});
