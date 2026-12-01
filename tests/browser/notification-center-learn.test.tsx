// The learning version of the notification center (app/demos/notification-center/notification-center-learn/):
// it must actually work, since people read it to understand the real one.
import "~/demos/notification-center/notification-center/tokens.css";
import "~/demos/notification-center/notification-center-learn/6-styles.css";
import { expect, test } from "vitest";
import { page, userEvent } from "vitest/browser";
import { render } from "vitest-browser-react";
import { createStore } from "~/demos/notification-center/notification-center-learn/1-store";
import {
  LearnBell,
  LearnCenter,
  LearnClearAll,
  LearnEmpty,
  LearnList,
  LearnPanel,
} from "~/demos/notification-center/notification-center-learn/5-components";

const bell = () => page.getByRole("button", { name: /^Notifications/ });
const panel = () => page.getByRole("region", { name: "Notifications" });
const card = (name: string) => page.getByRole("article", { name });
const toggle = (name: string) => page.getByRole("button", { name: `Show more: ${name}` });

async function setup() {
  const store = createStore([
    { title: "First", description: "One", details: "First details" },
    { title: "Second", details: "Second details" },
    { title: "Third" },
  ]);
  await render(
    <div style={{ padding: 24 }}>
      <LearnCenter store={store}>
        <LearnBell />
        <LearnPanel>
          <LearnList />
          <LearnEmpty />
          <LearnClearAll />
        </LearnPanel>
      </LearnCenter>
    </div>,
  );
  (bell().element() as HTMLElement).focus();
  await userEvent.keyboard("{Enter}");
  await expect.element(panel()).toHaveFocus();
  return store;
}

test("the bell names the count; opening focuses the panel; arrows move between cards and wrap", async () => {
  await setup();
  await expect.element(bell()).toHaveAccessibleName("Notifications, 3");
  await userEvent.keyboard("{ArrowDown}");
  await expect.element(card("First")).toHaveFocus();
  await userEvent.keyboard("{ArrowUp}");
  await expect.element(card("Third")).toHaveFocus();
  await userEvent.keyboard("{ArrowDown}");
  await expect.element(card("First")).toHaveFocus();
});

test("one card expanded at a time; collapsed details are inert", async () => {
  await setup();
  await card("First").click();
  await expect.element(toggle("First")).toHaveAttribute("aria-expanded", "true");
  await card("Second").click();
  await expect.element(toggle("Second")).toHaveAttribute("aria-expanded", "true");
  await expect.element(toggle("First")).toHaveAttribute("aria-expanded", "false");
  const details = document.getElementById(toggle("First").element().getAttribute("aria-controls") ?? "");
  expect(details?.inert).toBe(true);
});

test("Escape collapses first, then closes after the fade, and focus returns to the bell", async () => {
  await setup();
  await userEvent.keyboard("{ArrowDown}{Enter}");
  await expect.element(toggle("First")).toHaveAttribute("aria-expanded", "true");
  await userEvent.keyboard("{Escape}");
  await expect.element(toggle("First")).toHaveAttribute("aria-expanded", "false");
  await expect.element(panel()).toBeVisible();

  await userEvent.keyboard("{Escape}");
  // usePresence: still in the page while it fades out…
  expect(document.querySelector("[data-learn='panel']")?.getAttribute("data-state")).toBe("closed");
  // …then removed.
  await expect.poll(() => document.querySelector("[data-learn='panel']") === null).toBe(true);
  await expect.element(bell()).toHaveFocus();
});

test("dismiss and Clear all; the empty state is a status", async () => {
  await setup();
  await page.getByRole("button", { name: "Dismiss: Second" }).click();
  await expect.element(card("Second")).not.toBeInTheDocument();
  await expect.element(panel()).toHaveFocus();
  await page.getByRole("button", { name: "Clear all" }).click();
  await expect.element(page.getByRole("status")).toHaveTextContent("You're all caught up");
  await expect.element(bell()).toHaveAccessibleName("Notifications, 0");
});
