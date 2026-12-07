// Hold to confirm, as a visitor uses it in the demo: two pending releases, a ring per row deploys one, a bar deploys
// both. Pointer holds (full, early, drifted away, right-click), the keyboard's press twice (arm, confirm, Esc, Tab
// away), arrows between rows and where focus goes when one leaves, the wait before the check ("Deploying…"), a failing
// deploy, focus loss mid-hold, the empty state, and the look (sm, pills, outline with the sidebar's hairline, the
// primary blue, the rings' blue progress, the neutral tone, the shadcn theme, a card raised above the stage in dark). Real Chromium; holds run the default 1.5s.
import { expect, test } from "vitest";
import { page, userEvent } from "vitest/browser";
import { visit } from "./app";

const rings = () => [...document.querySelectorAll<HTMLButtonElement>("[data-hold='ring']")];
const ring = (i = 0) => rings()[i] as HTMLButtonElement;
const bar = () => document.querySelector<HTMLButtonElement>("[data-hold='bar']") as HTMLButtonElement;
const statusOf = (button: HTMLButtonElement) => (button.nextElementSibling as HTMLElement).textContent;
const names = () => [...document.querySelectorAll("[data-release] .font-medium")].map((el) => el.textContent);
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** A synthetic pointer press on a button (the primary mouse pointer, id 1). Returns move and release. */
function press(button: HTMLButtonElement, init: PointerEventInit = {}) {
  const box = button.getBoundingClientRect();
  const at = { pointerId: 1, isPrimary: true, bubbles: true, clientX: box.x + 8, clientY: box.y + 8 };
  button.dispatchEvent(new PointerEvent("pointerdown", { ...at, button: 0, ...init }));
  return {
    move: (dx: number, dy: number) =>
      button.dispatchEvent(new PointerEvent("pointermove", { ...at, clientX: box.right + dx, clientY: box.y + dy })),
    release: () => button.dispatchEvent(new PointerEvent("pointerup", at)),
  };
}

async function open() {
  await visit("/p/hold-to-confirm");
  await expect.element(page.getByRole("button", { name: "Hold to deploy all" })).toBeVisible(); // lazy chunk
}

test("each row's icon-only ring is named, and described by its service", async () => {
  await open();
  await expect.element(page.getByRole("button", { name: "Hold to deploy", exact: true })).toHaveLength(2);
  await expect
    .element(page.getByRole("button", { name: "Hold to deploy", exact: true }).first())
    .toHaveAccessibleDescription(/^Web app v2\.4\.1 · 3 commits.*Arrow keys move between releases/);
  expect(names()).toEqual(["Web app", "API"]);
});

test("holding a row's ring deploys that service: check, announcement, then the row leaves the queue", async () => {
  await open();
  press(ring(0));
  await expect.poll(() => ring(0).dataset.state).toBe("holding");
  await expect.poll(() => ring(0).dataset.state, { timeout: 6000 }).toBe("success");
  expect(statusOf(ring(0))).toBe("Web app v2.4.1 is live");
  await expect.poll(names, { timeout: 6000 }).toEqual(["API"]);
  await expect.element(page.getByRole("heading", { name: "Pending releases 1" })).toBeVisible();
});

test("releasing early cancels and slides back; a right-click never starts", async () => {
  await open();
  const hold = press(ring(1));
  await wait(200);
  hold.release();
  await expect.poll(() => ring(1).dataset.state).toBe("cancelling");
  await expect.poll(() => ring(1).dataset.state).toBe("idle");
  press(ring(1), { button: 2 }).release();
  expect(ring(1).dataset.state).toBe("idle");
  expect(names()).toHaveLength(2);
});

test("a press whose pointer is already gone doesn't lock the button: the next press still holds", async () => {
  await open();
  press(ring(0), { pointerId: 99 }); // capture throws for a pointer the browser doesn't know
  expect(ring(0).dataset.state).toBe("idle");
  press(ring(0));
  await expect.poll(() => ring(0).dataset.state).toBe("holding");
});

test("drifting a little keeps the hold; more than 40px away cancels", async () => {
  await open();
  const hold = press(bar());
  hold.move(20, 0);
  await wait(50);
  expect(bar().dataset.state).toBe("holding");
  hold.move(60, 0);
  await expect.poll(() => bar().dataset.state).toBe("cancelling");
});

test("keyboard: press twice. Enter arms (the hint bubble shows), Enter again deploys", async () => {
  await open();
  ring(0).focus();
  await userEvent.keyboard("{ArrowDown}"); // to the next row's ring, from the keyboard
  await expect.poll(() => document.activeElement === ring(1)).toBe(true);
  await expect.element(page.getByRole("button", { name: "Press twice to deploy", exact: true }).first()).toBeVisible();
  await userEvent.keyboard("{Enter}");
  await expect.poll(() => ring(1).dataset.state).toBe("armed");
  expect(statusOf(ring(1))).toBe("Press again to deploy");
  const caption = ring(1).querySelector("[data-hold-part='caption']") as HTMLElement;
  await expect.poll(() => getComputedStyle(caption).opacity).toBe("1");
  await userEvent.keyboard("{Enter}");
  await expect.poll(names, { timeout: 6000 }).toEqual(["Web app"]);
});

test("the wait before the check says what it is: “Deploying…”, shown, announced, aria-busy", async () => {
  await open();
  ring(0).focus();
  await userEvent.keyboard("{Enter}{Enter}");
  await expect.poll(() => ring(0).dataset.state).toBe("confirming");
  expect(ring(0).getAttribute("aria-busy")).toBe("true");
  expect(statusOf(ring(0))).toBe("Deploying…");
  const working = ring(0).querySelector("[data-hold-label='working']") as HTMLElement;
  expect(getComputedStyle(working).visibility).toBe("visible");
  await expect.poll(() => ring(0).dataset.state, { timeout: 6000 }).toBe("success");
  expect(ring(0).hasAttribute("aria-busy")).toBe(false);
});

test("keyboard: Escape, an arrow and Tab away all disarm", async () => {
  await open();
  ring(0).focus();
  await userEvent.keyboard("{ArrowDown}");
  await userEvent.keyboard("{Enter}");
  await expect.poll(() => ring(1).dataset.state).toBe("armed");
  await userEvent.keyboard("{Escape}");
  await expect.poll(() => ring(1).dataset.state).toBe("idle");
  await userEvent.keyboard("{Enter}");
  await expect.poll(() => ring(1).dataset.state).toBe("armed");
  await userEvent.keyboard("{ArrowUp}");
  await expect.poll(() => ring(1).dataset.state).toBe("idle");
  await userEvent.keyboard("{Enter}");
  await expect.poll(() => ring(0).dataset.state).toBe("armed");
  await userEvent.keyboard("{Tab}");
  await expect.poll(() => ring(0).dataset.state).toBe("idle");
});

test("the rings are one tab stop: arrows (wrapping), Home and End move; Tab goes on to the bar", async () => {
  await open();
  expect(rings().map((r) => r.tabIndex)).toEqual([0, -1]);
  ring(0).focus();
  await userEvent.keyboard("{ArrowDown}");
  expect(document.activeElement).toBe(ring(1));
  expect(rings().map((r) => r.tabIndex)).toEqual([-1, 0]);
  await userEvent.keyboard("{ArrowDown}"); // wraps
  expect(document.activeElement).toBe(ring(0));
  await userEvent.keyboard("{End}");
  expect(document.activeElement).toBe(ring(1));
  await userEvent.keyboard("{Home}{ArrowUp}");
  expect(document.activeElement).toBe(ring(1));
  await userEvent.keyboard("{Tab}");
  expect(document.activeElement).toBe(bar());
});

test("a deployed row hands focus to its neighbour; an empty queue to its button; restoring to the first ring", async () => {
  await open();
  ring(0).focus();
  await userEvent.keyboard("{Enter}{Enter}"); // deploy Web app: focus goes to the next row
  await expect.poll(names, { timeout: 6000 }).toEqual(["API"]);
  await expect.poll(() => document.activeElement).toBe(ring(0));
  await userEvent.keyboard("{Enter}{Enter}"); // the last one: the empty state's button
  const queueAgain = page.getByRole("button", { name: "Queue the samples again" });
  await expect.element(queueAgain, { timeout: 6000 }).toHaveFocus();
  await userEvent.keyboard("{Enter}");
  await expect.poll(() => document.activeElement).toBe(ring(0));
  await userEvent.keyboard("{ArrowDown}{Enter}{Enter}"); // the last row: focus goes back one
  await expect.poll(names, { timeout: 6000 }).toEqual(["Web app"]);
  await expect.poll(() => document.activeElement).toBe(ring(0));
});

test("a failing deploy shows and says “Couldn't deploy all”, in red even on the neutral tone; nothing leaves", async () => {
  await open();
  await page.getByRole("button", { name: "Make it fail" }).click();
  press(bar());
  await expect.poll(() => bar().dataset.state, { timeout: 6000 }).toBe("error");
  await expect.element(page.getByRole("button", { name: "Couldn't deploy all" })).toBeVisible();
  expect(statusOf(bar())).toBe("Couldn't deploy all");
  await expect.poll(() => getComputedStyle(bar()).borderTopColor).toBe("rgb(183, 28, 28)"); // --hold-danger
  expect(getComputedStyle(bar()).color).toBe("rgb(255, 255, 255)"); // the label stays readable on the blue
  expect(names()).toHaveLength(2);
});

test("deploy all empties the queue; the samples come back", async () => {
  await open();
  press(bar());
  await expect.element(page.getByText("Everything is live."), { timeout: 6000 }).toBeVisible();
  await page.getByRole("button", { name: "Queue the samples again" }).click();
  await expect.poll(names).toHaveLength(2);
});

test("focus leaving mid-hold cancels it", async () => {
  await open();
  bar().focus();
  press(bar());
  await expect.poll(() => bar().dataset.state).toBe("holding");
  bar().blur();
  await expect.poll(() => bar().dataset.state).toBe("cancelling");
});

test("size sm: 32px like the playground's .btn, pills; the rings are black outlines in the sidebar's hairline", async () => {
  await open();
  for (const el of [bar(), ring(0)]) {
    expect(el.getBoundingClientRect().height).toBe(32);
    expect(Number.parseFloat(getComputedStyle(el).borderTopLeftRadius)).toBeGreaterThanOrEqual(16); // pill / circle
  }
  const sidebar = getComputedStyle(document.querySelector(".sidebar") as HTMLElement).borderRightColor;
  const part = (name: string) => ring(0).querySelector(`[data-hold-part='${name}']`) as SVGElement;
  expect(ring(0).dataset.variant).toBe("outline");
  expect(getComputedStyle(ring(0)).backgroundColor).toBe("rgba(0, 0, 0, 0)");
  expect(getComputedStyle(ring(0)).color).toBe("rgb(0, 0, 0)"); // the icon stays black
  expect(getComputedStyle(part("track")).stroke).toBe(sidebar);
  expect(getComputedStyle(document.querySelector(".card") as HTMLElement).borderTopColor).toBe(sidebar);
});

test("tone accent: only the progress is blue, still blue when done around the (black) check; the rest stays black", async () => {
  await open();
  const arc = ring(0).querySelector("[data-hold-part='arc']") as SVGElement;
  expect(ring(0).dataset.tone).toBe("accent");
  expect(getComputedStyle(arc).stroke).toBe("rgb(26, 111, 232)"); // --accent-fill
  press(ring(0));
  await expect.poll(() => ring(0).dataset.state).toBe("holding");
  await expect.poll(() => getComputedStyle(ring(0)).color).toBe("rgb(0, 0, 0)"); // the icon doesn't turn blue
  await expect.poll(() => ring(0).dataset.state, { timeout: 6000 }).toBe("success");
  const check = ring(0).querySelector("[data-hold-part='check']") as SVGElement;
  expect(getComputedStyle(check).stroke).toBe("rgb(0, 0, 0)"); // the check is black…
  expect(getComputedStyle(arc).stroke).toBe("rgb(26, 111, 232)"); // …and the ring around it stays blue
});

test("primary: the call to action is the same blue with white text, light and dark", async () => {
  await open();
  expect(bar().dataset.variant).toBe("primary");
  expect(getComputedStyle(bar()).backgroundColor).toBe("rgb(26, 111, 232)"); // --accent-fill
  expect(getComputedStyle(bar()).color).toBe("rgb(255, 255, 255)"); // --on-accent
  document.documentElement.classList.add("dark");
  try {
    await expect.poll(() => getComputedStyle(bar()).backgroundColor).toBe("rgb(26, 111, 232)");
    await expect.poll(() => getComputedStyle(bar()).color).toBe("rgb(255, 255, 255)");
  } finally {
    document.documentElement.classList.remove("dark");
  }
});

test("tone neutral: the hold tints in the text colour, not red", async () => {
  await open();
  ring(0).dataset.tone = "neutral"; // the demo's rings are accent; neutral is the component's other quiet tone
  const s = getComputedStyle(ring(0));
  expect(ring(0).dataset.tone).toBe("neutral");
  expect(s.getPropertyValue("--hold-tone").trim()).toBe(s.getPropertyValue("--hold-fg").trim());
  press(ring(0));
  await expect.poll(() => getComputedStyle(ring(0)).color).toBe("rgb(0, 0, 0)"); // --contrast, light theme
});

test("the card sits above the stage: lighter than it in light and in dark", async () => {
  await open();
  const card = document.querySelector(".card") as HTMLElement;
  const stage = document.querySelector(".stage") as HTMLElement;
  const light = (el: HTMLElement) =>
    (getComputedStyle(el).backgroundColor.match(/\d+/g) ?? []).slice(0, 3).reduce((a, n) => a + Number(n), 0);
  expect(light(card)).toBeGreaterThan(light(stage));
  document.documentElement.classList.add("dark");
  try {
    await expect.poll(() => light(card) > light(stage)).toBe(true);
  } finally {
    document.documentElement.classList.remove("dark");
  }
});

test("theme shadcn takes its colours from the project's variables", async () => {
  await open();
  const host = bar().parentElement as HTMLElement;
  const vars = {
    "--foreground": "rgb(10, 10, 10)",
    "--input": "rgb(229, 229, 229)",
    "--destructive": "rgb(231, 0, 11)",
  };
  for (const [name, value] of Object.entries(vars)) host.style.setProperty(name, value);
  bar().dataset.holdTheme = "shadcn";
  bar().dataset.variant = "outline"; // the demo's is primary; the outline one shows --input as its border
  await expect.poll(() => getComputedStyle(bar()).color).toBe("rgb(10, 10, 10)"); // after the colour transition
  await expect.poll(() => getComputedStyle(bar()).borderTopColor).toBe("rgb(229, 229, 229)");
  expect(getComputedStyle(bar()).getPropertyValue("--hold-danger").trim()).toBe("rgb(231, 0, 11)");
});

test("theme shadcn: primary and the accent progress take the project's --primary, not our blue", async () => {
  await open();
  expect(bar().dataset.holdTheme).toBe("portfolio"); // the demo opts into the playground's own theme
  const host = bar().parentElement as HTMLElement;
  host.style.setProperty("--primary", "rgb(124, 58, 237)");
  host.style.setProperty("--primary-foreground", "rgb(250, 250, 250)");
  bar().dataset.holdTheme = "shadcn";
  await expect.poll(() => getComputedStyle(bar()).backgroundColor).toBe("rgb(124, 58, 237)");
  await expect.poll(() => getComputedStyle(bar()).color).toBe("rgb(250, 250, 250)");
  const rowHost = ring(0).closest("li") as HTMLElement;
  rowHost.style.setProperty("--primary", "rgb(124, 58, 237)");
  ring(0).dataset.holdTheme = "shadcn";
  const arc = ring(0).querySelector("[data-hold-part='arc']") as SVGElement;
  await expect.poll(() => getComputedStyle(arc).stroke).toBe("rgb(124, 58, 237)");
});
