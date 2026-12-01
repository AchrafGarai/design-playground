// The notification center: keyboard and focus (decisions §12, §19, §21), swipe and exit (§22, §23).
// Real Chromium: real focus, real Radix dismiss layer, real transitions, real pointer events.
import { expect, test } from "vitest";
import { commands, page, userEvent } from "vitest/browser";
import { visit } from "./app";

const card = (name: string) => page.getByRole("article", { name });
const panel = () => page.getByRole("region", { name: /^Notifications/ });
const bell = () => page.getByRole("button", { name: /^Notifications/ });
const cards = () => document.querySelectorAll<HTMLElement>("[data-nc-part='notification']");

async function openWithKeyboard() {
  await visit("/p/notification-center");
  await expect.element(bell()).toBeVisible(); // the demo is a lazy chunk
  (bell().element() as HTMLElement).focus();
  await userEvent.keyboard("{Enter}");
  await expect.element(panel()).toHaveFocus();
}

async function openWithPointer() {
  await visit("/p/notification-center");
  await bell().click();
  await expect.element(card("Build failed on main")).toBeVisible();
  // Let the opening cascade finish so cards are at rest.
  await expect.poll(() => panel().query()?.hasAttribute("data-entered")).toBe(true);
}

/** Presses on a card's body and drags it by (dx, dy) in `steps` moves, `stepDelay` ms apart. */
async function drag(name: string, dx: number, dy: number, steps: number, stepDelay: number) {
  const box = card(name).element().getBoundingClientRect();
  await commands.pointerDown("article", name, 40, box.height / 2);
  await commands.pointerMove(dx, dy, steps, stepDelay);
  await commands.pointerUp();
}

/* ── Keyboard and focus ── */

test("opening the panel focuses it; the first arrow enters the list", async () => {
  await openWithKeyboard();
  await userEvent.keyboard("{ArrowDown}");
  await expect.element(card("Lena Ortiz")).toHaveFocus();
});

test("arrows wrap at both ends; Home and End jump", async () => {
  await openWithKeyboard();
  await userEvent.keyboard("{ArrowDown}");
  await userEvent.keyboard("{ArrowUp}");
  await expect.element(card("Deploy finished")).toHaveFocus();
  await userEvent.keyboard("{ArrowDown}");
  await expect.element(card("Lena Ortiz")).toHaveFocus();
  await userEvent.keyboard("{End}");
  await expect.element(card("Deploy finished")).toHaveFocus();
  await userEvent.keyboard("{Home}");
  await expect.element(card("Lena Ortiz")).toHaveFocus();
});

test("every card is an article, whatever it holds; only expandable ones get a disclosure button", async () => {
  await openWithKeyboard();
  expect(page.getByRole("article").elements()).toHaveLength(4);
  await expect.element(page.getByRole("button", { name: "Show more: Deploy finished" })).not.toBeInTheDocument();
  await expect.element(page.getByRole("button", { name: "Show more: Lena Ortiz" })).toBeInTheDocument();
});

test("Delete dismisses and focus lands on the next card", async () => {
  await openWithKeyboard();
  await userEvent.keyboard("{ArrowDown}{ArrowDown}");
  await expect.element(card("Build failed on main")).toHaveFocus();
  await userEvent.keyboard("{Delete}");
  await expect.element(card("Design review in 10 minutes")).toHaveFocus();
  await expect.element(card("Build failed on main")).not.toBeInTheDocument();
});

test("Escape collapses before it closes, then focus returns to the bell", async () => {
  await openWithKeyboard();
  await userEvent.keyboard("{ArrowDown}{Enter}");
  const toggle = page.getByRole("button", { name: "Show more: Lena Ortiz" });
  await expect.element(toggle).toHaveAttribute("aria-expanded", "true");

  await userEvent.keyboard("{Escape}");
  await expect.element(toggle).toHaveAttribute("aria-expanded", "false");
  await expect.element(panel()).toBeVisible();
  await expect.element(card("Lena Ortiz")).toHaveFocus();

  await userEvent.keyboard("{Escape}");
  await expect.element(panel()).not.toBeInTheDocument();
  await expect.element(bell()).toHaveFocus();
});

test("Clear all is after the list, announces, and leaves focus on the panel", async () => {
  await openWithKeyboard();
  await page.getByRole("button", { name: "Clear all" }).click();
  await expect.poll(() => page.getByRole("article").elements().length).toBe(0);
  await expect
    .poll(() => document.querySelector("[data-nc-part='announcer']")?.textContent)
    .toBe("All notifications cleared");
  await expect.element(panel()).toHaveFocus();
});

/* ── Swipe and exit ── */

test("a short, slow drag springs back; the card stays", async () => {
  await openWithPointer();
  await drag("Build failed on main", 60, 0, 30, 16);
  const li = cards()[1] as HTMLElement;
  await expect.poll(() => li.style.translate).toBe("");
  await expect.element(card("Build failed on main")).toBeVisible();
  expect(li.hasAttribute("data-dismissing")).toBe(false);
});

test("a far drag dismisses; the gap closes and the next card moves up", async () => {
  await openWithPointer();
  const nextTop = card("Design review in 10 minutes").element().getBoundingClientRect().top;
  const released = performance.now();
  await drag("Build failed on main", 260, 0, 12, 16);
  await expect.element(card("Build failed on main")).not.toBeInTheDocument();
  expect(performance.now() - released).toBeLessThan(2000);
  expect(card("Design review in 10 minutes").element().getBoundingClientRect().top).toBeLessThan(nextTop);
});

test("a short fast flick dismisses (projected distance, not just distance)", async () => {
  await openWithPointer();
  await drag("Build failed on main", 120, 0, 2, 0);
  await expect.element(card("Build failed on main")).not.toBeInTheDocument();
});

test("dragging the wrong way rubber-bands and springs back", async () => {
  await openWithPointer();
  const box = card("Build failed on main").element().getBoundingClientRect();
  await commands.pointerDown("article", "Build failed on main", 200, box.height / 2);
  await commands.pointerMove(-180, 0, 20, 0);
  const offset = Number.parseFloat((cards()[1] as HTMLElement).style.translate);
  expect(offset).toBeLessThan(0);
  expect(Math.abs(offset)).toBeLessThan(40); // 180px of travel resisted to under a tenth of the width
  await commands.pointerUp();
  await expect.element(card("Build failed on main")).toBeVisible();
});

test("a vertical drag is a scroll, not a swipe", async () => {
  await openWithPointer();
  await drag("Build failed on main", 8, 120, 20, 0);
  await new Promise((r) => setTimeout(r, 400));
  await expect.element(card("Build failed on main")).toBeVisible();
});

test("the X dismisses after the exit", async () => {
  await openWithPointer();
  await userEvent.hover(card("Build failed on main"));
  await page.getByRole("button", { name: "Dismiss: Build failed on main" }).click();
  await expect.element(card("Build failed on main")).not.toBeInTheDocument();
  expect(page.getByRole("article").elements()).toHaveLength(3);
});

/* ── Pure CSS states (no React state behind them) ── */

const opacity = (name: string) =>
  getComputedStyle(page.getByRole("button", { name: `Dismiss: ${name}` }).element()).opacity;

test("the corner controls show on hover and on keyboard focus", async () => {
  await openWithKeyboard();
  expect(opacity("Lena Ortiz")).toBe("0");
  await userEvent.keyboard("{ArrowDown}");
  await expect.poll(() => opacity("Lena Ortiz")).toBe("1");

  await userEvent.hover(card("Build failed on main"));
  await expect.poll(() => opacity("Build failed on main")).toBe("1");
});
