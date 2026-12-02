// The playground shell: top bar, sidebar, drawer, theme and sound, home and about, the demo workspace.
import { expect, test, vi } from "vitest";
import { commands, page, userEvent } from "vitest/browser";
import { expectHidden, reload, url, visit } from "./app";

const sidebar = () => page.getByRole("complementary", { name: "Projects sidebar" });
const html = () => document.documentElement;

function collectErrors() {
  const errors: string[] = [];
  const spy = vi.spyOn(console, "error").mockImplementation((...args) => errors.push(args.map(String).join(" ")));
  const onError = (e: ErrorEvent) => errors.push(e.message);
  window.addEventListener("error", onError);
  return {
    errors,
    stop() {
      spy.mockRestore();
      window.removeEventListener("error", onError);
    },
  };
}

test("top bar holds the nav and the sound + theme toggles; sidebar holds projects", async () => {
  await visit("/");
  const header = page.getByRole("banner");
  await expect
    .element(header.getByRole("navigation", { name: "Primary" }).getByRole("link", { name: "Home" }))
    .toHaveAttribute("aria-current", "page");
  await expect.element(header.getByRole("button", { name: "Interface sound" })).toBeVisible();
  await expect.element(header.getByRole("button", { name: /Switch to (dark|light) theme/ })).toBeVisible();
  await expect.element(sidebar().getByRole("link", { name: /Mood → UI/ })).toBeVisible();
  await expect.element(sidebar().getByRole("button", { name: "Interface sound" })).not.toBeInTheDocument();
});

test("floating nav appears after scrolling past the top bar", async () => {
  await page.viewport(1280, 480);
  await visit("/about");
  const quick = page.getByRole("navigation", { name: "Quick" });
  await expect.element(quick).not.toBeInTheDocument(); // aria-hidden + inert until the top bar scrolls away
  window.scrollTo(0, 1500);
  await expect.element(quick).toBeVisible();
  // The back-to-top ring shows page progress.
  await expect
    .poll(() => {
      const circle = quick.element().querySelector("circle");
      return circle ? Number(getComputedStyle(circle).strokeDashoffset.replace("px", "")) : Number.POSITIVE_INFINITY;
    })
    .toBeLessThan(100);
});

test("sidebar → Mood → UI → full screen, with no console errors", async () => {
  const log = collectErrors();
  await visit("/");
  const link = sidebar().getByRole("link", { name: /Mood → UI/ });
  await expect.element(link).toBeVisible();

  await link.click();
  await expect.poll(() => url.current).toBe("/p/mood-ui");
  await expect.element(link).toHaveAttribute("aria-current", "page");
  await expect.element(page.getByRole("heading", { level: 1, name: "Mood → UI" })).toBeVisible();
  await expect.element(page.getByRole("article", { name: "Sample card" })).toBeVisible();

  await page.getByRole("link", { name: "Open full screen" }).click();
  await expect.poll(() => url.current).toMatch(/view=full/);
  await expectHidden(sidebar());
  await expectHidden(page.getByRole("banner"));
  await expect.element(page.getByRole("button", { name: "About this demo" })).not.toBeInTheDocument();
  await expect.element(page.getByRole("article", { name: "Sample card" })).toBeVisible();

  // A visible way out besides Esc.
  await page.getByRole("link", { name: "Exit full screen" }).click();
  await expect.poll(() => url.current).toBe("/p/mood-ui");
  await expect.element(sidebar()).toBeVisible();

  // A direct load of the full view (pre-paint step) must also hide the chrome.
  await visit("/p/mood-ui?view=full");
  await expectHidden(sidebar());
  await expect.element(page.getByRole("article", { name: "Sample card" })).toBeVisible();

  log.stop();
  expect(log.errors).toEqual([]);
});

test("at 375px the sidebar is a drawer, with no horizontal scroll", async () => {
  await page.viewport(375, 812);
  for (const path of ["/", "/p/mood-ui"]) {
    await visit(path);
    await expect.poll(() => html().scrollWidth > window.innerWidth).toBe(false);
  }
  await visit("/");
  const drawer = page.getByRole("dialog", { name: "Projects sidebar" });
  await expectHidden(drawer);
  await page.getByRole("button", { name: "Open projects" }).click();
  await expect.element(drawer).toBeVisible();
  await userEvent.keyboard("{Escape}");
  await expectHidden(drawer);
  await page.getByRole("button", { name: "Open projects" }).click();
  await drawer.getByRole("link", { name: /Mood → UI/ }).click();
  await expect.poll(() => url.current).toBe("/p/mood-ui");
  await expectHidden(drawer);
});

test("project rows support arrow-key navigation", async () => {
  await visit("/");
  const projects = page.getByRole("region", { name: /^Projects/ });
  // Newest first: Notification center, Ribbon, Mood → UI.
  const row = projects.getByRole("link", { name: /Ribbon/ });
  const next = projects.getByRole("link", { name: /Mood → UI/ });
  (row.element() as HTMLElement).focus();
  await userEvent.keyboard("{ArrowDown}");
  await expect.element(next).toHaveFocus();
  await userEvent.keyboard("{ArrowUp}");
  await expect.element(row).toHaveFocus();
  await userEvent.keyboard("{Enter}");
  await expect.poll(() => url.current).toBe("/p/ribbon");
});

test("theme toggle switches to dark, persists across reloads, without console errors", async () => {
  const log = collectErrors();
  await commands.colorScheme("light");
  await visit("/");
  expect(html().classList.contains("dark")).toBe(false);
  await page.getByRole("button", { name: "Switch to dark theme" }).click();
  await expect.poll(() => html().classList.contains("dark")).toBe(true);
  await reload();
  await expect.poll(() => html().classList.contains("dark")).toBe(true);
  await expect.element(page.getByRole("button", { name: "Switch to light theme" })).toBeVisible();
  log.stop();
  expect(log.errors).toEqual([]);
});

test("OS dark preference is the default", async () => {
  await commands.colorScheme("dark");
  await visit("/");
  await expect.poll(() => html().classList.contains("dark")).toBe(true);
});

test("sound toggle is off by default and remembers being turned on", async () => {
  await visit("/");
  const toggle = page.getByRole("button", { name: "Interface sound" });
  await expect.element(toggle).toHaveAttribute("aria-pressed", "false");
  await toggle.click();
  await expect.element(toggle).toHaveAttribute("aria-pressed", "true");
  await reload();
  await expect.element(page.getByRole("button", { name: "Interface sound" })).toHaveAttribute("aria-pressed", "true");
});

test("tag filter narrows the project list", async () => {
  await visit("/");
  const filters = page.getByRole("group", { name: "Filter projects by tag" });
  await expect.element(filters.getByRole("button", { name: "All" })).toHaveAttribute("aria-pressed", "true");
  await filters.getByRole("button", { name: "motion" }).click();
  await expect.element(filters.getByRole("button", { name: "motion" })).toHaveAttribute("aria-pressed", "true");
  await expect
    .element(page.getByRole("region", { name: /^Projects/ }).getByRole("link", { name: /Mood → UI/ }))
    .toBeVisible();
});

test("demo opens directly: stage fills the view, details live in the info panel", async () => {
  await page.viewport(1280, 800);
  await visit("/p/mood-ui");
  await expect.element(page.getByRole("article", { name: "Sample card" })).toBeVisible();
  // The workspace fits the viewport: no page scroll, no footer.
  await expect.poll(() => html().scrollHeight > window.innerHeight + 1).toBe(false);
  await expect.element(page.getByRole("contentinfo")).not.toBeInTheDocument();

  const info = page.getByRole("dialog", { name: "Mood → UI" });
  await expectHidden(info);
  await page.getByRole("button", { name: "About this demo" }).click();
  await expect.element(info).toBeVisible();
  await expect.element(info.getByText(/Type a mood/)).toBeVisible();
  await expect.element(page.getByRole("button", { name: "About this demo" })).toHaveAttribute("aria-expanded", "true");
  await userEvent.keyboard("{Escape}");
  await expectHidden(info);
  await userEvent.keyboard("i");
  await expect.element(info).toBeVisible();

  await userEvent.keyboard("{Escape}");
  await userEvent.keyboard("p");
  await expect.element(page.getByRole("complementary", { name: "Performance" })).toBeVisible();
  await expect
    .element(page.getByRole("button", { name: "Performance overlay" }))
    .toHaveAttribute("aria-pressed", "true");
});

test("Home and About follow the portfolio: work, elsewhere, contact; experience, colophon", async () => {
  await visit("/");
  for (const name of ["Projects", "Selected work", "Elsewhere", "Let's work together"]) {
    await expect.element(page.getByRole("heading", { name: new RegExp(`^${name}`) })).toBeVisible();
  }
  await expect
    .element(page.getByRole("link", { name: /AIchor/ }))
    .toHaveAttribute("href", expect.stringMatching(/work\.achrafgarai\.com\/work\/aichor/));

  await page.getByRole("banner").getByRole("link", { name: "About" }).click();
  await expect.poll(() => url.current).toBe("/about");
  await expect.element(page.getByRole("heading", { level: 1, name: "About" })).toBeVisible();
  for (const name of ["Experience", "Capabilities", "Colophon", "Say hello"]) {
    await expect.element(page.getByRole("heading", { name, exact: true })).toBeInTheDocument();
  }
  await expect.element(page.getByRole("img", { name: "Portrait of Achraf Garai" })).toBeVisible();
  await expect
    .element(page.getByRole("banner").getByRole("link", { name: "About" }))
    .toHaveAttribute("aria-current", "page");
});
