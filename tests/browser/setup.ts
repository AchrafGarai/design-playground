// Runs before every browser test: a fresh, light, desktop-sized page with empty storage.
import { beforeEach, vi } from "vitest";
import { commands, page } from "vitest/browser";
import { forgetScreen } from "./app";

// Production behaviour (e.g. Mood → UI's 3 AI tries per session), like the deployed site: dev-only shortcuts off.
// Set here, before any demo module is imported (they read it at import time).
vi.stubEnv("DEV", false);

// Headless Chromium crashes running a View Transition inside the test iframe. React Router falls back to a plain
// navigation when the API is missing (as in browsers without it); nothing here tests the transition itself.
Object.defineProperty(document, "startViewTransition", { value: undefined, configurable: true });

beforeEach(async () => {
  forgetScreen();
  localStorage.clear();
  sessionStorage.clear();
  const html = document.documentElement;
  html.className = "";
  delete html.dataset.view;
  window.scrollTo(0, 0);
  await page.viewport(1280, 720);
  await commands.colorScheme("light");
});
