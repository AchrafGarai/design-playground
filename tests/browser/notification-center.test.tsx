// The notification center, as a visitor uses it: the bell and its badge, keyboard and focus, expand, dismiss,
// Clear all, the live region, and the opt-in shadcn theme. Real Chromium: real focus, Radix and transitions.
import { expect, test } from "vitest";
import { page, userEvent } from "vitest/browser";
import { visit } from "./app";

const bell = () => page.getByRole("button", { name: /^Notifications/ });
const panel = () => page.getByRole("region", { name: /^Notifications/ });
const card = (name: string) => page.getByRole("listitem", { name });
const titles = () =>
  [...document.querySelectorAll("[data-nc-part='notification']")].map(
    (li) => li.querySelector("[data-nc-part='title']")?.textContent,
  );

async function open() {
  await visit("/p/notification-center");
  await expect.element(bell()).toBeVisible(); // the demo is a lazy chunk
  (bell().element() as HTMLElement).focus();
  await userEvent.keyboard("{Enter}");
  await expect.element(panel()).toHaveFocus();
  await expect.poll(() => panel().query()?.hasAttribute("data-entered")).toBe(true);
}

test("the bell names the unread count; opening clears the badge, cards keep their dot", async () => {
  await visit("/p/notification-center");
  await expect.element(bell()).toHaveAccessibleName("Notifications, 4 unread");
  await bell().click();
  await expect.element(bell()).toHaveAccessibleName("Notifications");
  expect(document.querySelector("[data-nc-part='badge']")).toBeNull();
  await expect.element(card("Lena Ortiz")).toHaveAttribute("data-unread");
});

test("arrows move through the cards, Home and End jump", async () => {
  await open();
  await userEvent.keyboard("{ArrowDown}");
  await expect.element(card("Lena Ortiz")).toHaveFocus();
  await userEvent.keyboard("{End}");
  await expect.element(card("Deploy finished")).toHaveFocus();
  await userEvent.keyboard("{Home}");
  await expect.element(card("Lena Ortiz")).toHaveFocus();
});

test("Enter expands a card with details and actions; Escape collapses it before closing the panel", async () => {
  await open();
  await userEvent.keyboard("{ArrowDown}{Enter}");
  await expect.element(card("Lena Ortiz")).toHaveAttribute("data-state", "expanded");
  await expect.element(page.getByRole("group", { name: "Actions for Lena Ortiz" })).toBeVisible();
  await userEvent.keyboard("{Escape}");
  await expect.element(card("Lena Ortiz")).toHaveAttribute("data-state", "collapsed");
  await expect.element(panel()).toBeVisible();
  await userEvent.keyboard("{Escape}");
  await expect.element(bell()).toHaveFocus();
});

test("only cards with something hidden can expand", async () => {
  await open();
  await expect.element(page.getByRole("button", { name: "Show more: Lena Ortiz" })).toBeInTheDocument();
  await expect.element(page.getByRole("button", { name: "Show more: Deploy finished" })).not.toBeInTheDocument();
});

test("Delete dismisses the focused card and focus moves to the next one", async () => {
  await open();
  await userEvent.keyboard("{ArrowDown}{Delete}");
  await expect.poll(titles).not.toContain("Lena Ortiz");
  await expect.element(card("Build failed on main")).toHaveFocus();
});

test("a quick action that dismisses on select removes its card", async () => {
  await open();
  await page.getByRole("button", { name: "Accept" }).click({ force: true });
  await expect.poll(titles).not.toContain("Design review in 10 minutes");
});

test("Clear all empties the list, announces it, and shows the empty state", async () => {
  await open();
  await page.getByRole("button", { name: "Clear all" }).click();
  await expect.element(page.getByRole("status").filter({ hasText: "You're all caught up" })).toBeVisible();
  await expect
    .poll(() => document.querySelector("[data-nc-part='announcer']")?.textContent)
    .toBe("All notifications cleared");
  await expect.element(page.getByRole("button", { name: "Clear all" })).not.toBeInTheDocument();
});

test("a new notification while closed raises the badge and is announced", async () => {
  await visit("/p/notification-center");
  await page.getByRole("button", { name: "Send notification" }).click();
  await expect.element(bell()).toHaveAccessibleName("Notifications, 5 unread");
  expect(document.querySelector("[data-nc-part='badge']")?.hasAttribute("data-pinging")).toBe(true);
  await expect.poll(() => document.querySelector("[data-nc-part='announcer']")?.textContent).toMatch(/^New from /);
});

test("the shadcn theme maps the colours to the host's shadcn variables", async () => {
  await visit("/p/notification-center"); // loads tokens.css
  await expect.element(bell()).toBeVisible();
  // A shadcn project defines --popover; theme="shadcn" puts data-nc-theme="shadcn" on every data-nc element.
  const host = document.createElement("div");
  host.style.setProperty("--popover", "rgb(1, 2, 3)");
  host.innerHTML = '<span data-nc data-nc-theme="shadcn"></span><span data-nc></span>';
  document.body.append(host);
  const [shadcn, ours] = [...host.children] as HTMLElement[];
  expect(
    getComputedStyle(shadcn as HTMLElement)
      .getPropertyValue("--nc-panel")
      .trim(),
  ).toBe("rgb(1, 2, 3)");
  expect(
    getComputedStyle(ours as HTMLElement)
      .getPropertyValue("--nc-panel")
      .trim(),
  ).not.toBe("rgb(1, 2, 3)");
  host.remove();
});
