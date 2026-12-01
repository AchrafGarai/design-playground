// Renders the playground's real routes in memory (React Router's routes stub), with the same pre-paint step the
// prerendered HTML runs. Lets browser tests navigate, "reload" and read the URL like a visitor would.
import { createRoutesStub, useLocation } from "react-router";
import { expect } from "vitest";
import type { Locator } from "vitest/browser";
import { render } from "vitest-browser-react";
import { applyPrePaint } from "~/lib/pre-paint";
import App from "~/root";
import About from "~/routes/about";
import Demo from "~/routes/demo";
import Home from "~/routes/home";

/** The router's current path + search, updated on every navigation. */
export const url = { current: "/" };

function Root() {
  const location = useLocation();
  url.current = location.pathname + location.search;
  return <App />;
}

let screen: Awaited<ReturnType<typeof render>> | undefined;
/** Called before each test: the previous test's screen was already cleaned up by vitest-browser-react. */
export const forgetScreen = () => {
  screen = undefined;
};

/** Loads a URL like a fresh page visit: pre-paint (theme, ?view=full), then the app. */
export async function visit(path: string) {
  if (screen) await screen.unmount();
  document.documentElement.className = "";
  delete document.documentElement.dataset.view;
  applyPrePaint(new URL(path, "http://localhost").search);
  const Stub = createRoutesStub([
    {
      path: "/",
      Component: Root,
      children: [
        { index: true, Component: Home },
        { path: "about", Component: About },
        { path: "p/:slug", Component: Demo },
      ],
    },
  ]);
  screen = await render(<Stub initialEntries={[path]} />);
  url.current = path;
  return screen;
}

/** A reload: same URL, fresh app, storage kept. */
export const reload = () => visit(url.current);

/** Hidden = not rendered, or rendered but not visible (Playwright's toBeHidden). Role queries skip hidden elements,
 *  so `.not.toBeVisible()` alone would fail on "not found". */
export async function expectHidden(locator: Locator) {
  await expect
    .poll(() => {
      const el = locator.query();
      return !el || !el.checkVisibility();
    })
    .toBe(true);
}
