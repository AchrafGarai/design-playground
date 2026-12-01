import path from "node:path";
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { playwright } from "@vitest/browser-playwright";
import { defineConfig } from "vitest/config";
import * as commands from "./tests/browser/commands";

// Two projects, one runner:
// - unit: plain Node tests (tokens, contrast, isolation, server logic).
// - browser: real Chromium (Vitest browser mode). The app's routes are rendered in memory, so focus, Radix,
//   CSS transitions and pointer gestures behave as on the site. Playwright is only the browser driver here.
export default defineConfig({
  resolve: { alias: { "~": path.resolve(import.meta.dirname, "app") } },
  test: {
    projects: [
      {
        extends: true,
        test: { name: "unit", include: ["tests/unit/**/*.test.ts"], environment: "node" },
      },
      {
        extends: true,
        plugins: [tailwindcss(), react()],
        // Pre-bundle every dependency the app can lazy-load (demos), so Vite never re-optimises mid-run: that forces
        // a page reload, which drops the browser connection.
        optimizeDeps: { entries: ["app/**/*.tsx", "tests/browser/**/*.tsx"] },
        test: {
          name: "browser",
          include: ["tests/browser/**/*.test.tsx"],
          setupFiles: ["tests/browser/setup.ts"],
          testTimeout: 20_000,
          browser: {
            enabled: true,
            headless: true,
            provider: playwright(),
            instances: [{ browser: "chromium" }],
            viewport: { width: 1280, height: 720 },
            commands,
          },
        },
      },
    ],
  },
});
