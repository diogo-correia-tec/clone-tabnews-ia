import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    include: ["tests/**/*.test.js"],
    globalSetup: ["./tests/global-setup.js"],
    pool: "vmThreads",
    hookTimeout: 180000,
    testTimeout: 30000,
    expect: {
      requireAssertions: true,
    },
  },
});
