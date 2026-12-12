import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

export default defineConfig({
  plugins: [react()],
  test: {
  environment: "jsdom",
  environmentOptions: { jsdom: { url: "http://localhost:5000" } },
  globals: true,
  setupFiles: ["./src/test/setup.ts"],
  css: false,
  coverage: {
    provider: "v8",
    reporter: ["text", "html"],
    reportsDirectory: "./reports/coverage",
    include: ["src/**/*.{ts,tsx}"],
    exclude: ["src/main.tsx", "src/test/**", "src/**/*.test.{ts,tsx}", "src/vite-env.d.ts", "src/types.ts"],
    thresholds: { lines: 75, branches: 75, functions: 75, statements: 75 },
  },
},
});