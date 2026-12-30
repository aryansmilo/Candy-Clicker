import { defineConfig } from "vitest/config";
export default defineConfig({
  base: "./",
  build: {
    rolldownOptions: {
      output: {
        codeSplitting: { groups: [{ name: "runtime", test: /node_modules/ }] },
      },
    },
  },
  server: { hmr: false },
  test: { include: ["tests/**/*.test.ts"] },
});
