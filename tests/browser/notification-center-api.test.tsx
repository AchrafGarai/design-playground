// The notification center used directly as a library (its own store, custom cards, controlled props), for the
// behaviours the demo page can't reach: controlled expansion, fields inside a card, programmatic dismiss mid-swipe,
// the shared clock, the empty-state announcement and the dev-only ARIA warning (decisions §25).
import "~/demos/notification-center/notification-center/tokens.css";
import "~/demos/notification-center/notification-center/styles.css";
import { useState } from "react";
import { afterEach, expect, test, vi } from "vitest";
import { commands, page, userEvent } from "vitest/browser";
import { render } from "vitest-browser-react";
import {
  createNotificationStore,
  Notification,
  NotificationCenter,
  NotificationDescription,
  NotificationEmpty,
  NotificationExpanded,
  NotificationList,
  NotificationPanel,
  NotificationSummary,
  NotificationTime,
  NotificationTitle,
  NotificationTrigger,
} from "~/demos/notification-center/notification-center";

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

const panel = () => page.getByRole("region", { name: /^Notifications/ });
const card = (name: string) => page.getByRole("article", { name });

async function open() {
  await page.getByRole("button", { name: /^Notifications/ }).click();
  await expect.element(panel()).toBeVisible();
}

function Center({
  store,
  children,
}: {
  store: ReturnType<typeof createNotificationStore>;
  children?: React.ReactNode;
}) {
  return (
    <div style={{ padding: 24 }}>
      <NotificationCenter store={store}>
        <NotificationTrigger>Bell</NotificationTrigger>
        <NotificationPanel>
          {children ?? <NotificationList />}
          <NotificationEmpty>You're all caught up</NotificationEmpty>
        </NotificationPanel>
      </NotificationCenter>
    </div>
  );
}

function Controlled({ changes }: { changes: boolean[] }) {
  const [expanded, setExpanded] = useState(false);
  return (
    <NotificationList>
      {(n) =>
        n.id === "a" ? (
          <Notification
            id="a"
            expanded={expanded}
            onExpandedChange={(v) => {
              changes.push(v);
              setExpanded(v);
            }}
          >
            <NotificationSummary>
              <NotificationTitle />
            </NotificationSummary>
            <NotificationExpanded />
          </Notification>
        ) : (
          <Notification id={n.id}>
            <NotificationSummary>
              <NotificationTitle />
            </NotificationSummary>
            <NotificationExpanded />
          </Notification>
        )
      }
    </NotificationList>
  );
}

test("a controlled card hears onExpandedChange from Escape and from a single-mode collapse", async () => {
  const store = createNotificationStore({
    initial: [
      { id: "a", title: "Controlled", details: "A details" },
      { id: "b", title: "Uncontrolled", details: "B details" },
    ],
  });
  const changes: boolean[] = [];
  await render(
    <Center store={store}>
      <Controlled changes={changes} />
    </Center>,
  );
  await open();

  await card("Controlled").click();
  await expect.poll(() => changes).toEqual([true]);
  // Escape collapses it through the controlled path.
  (card("Controlled").element() as HTMLElement).focus();
  await userEvent.keyboard("{Escape}");
  await expect.poll(() => changes).toEqual([true, false]);
  await expect.element(panel()).toBeVisible();

  // Opening another card in single mode collapses the controlled one, and it's told.
  await card("Controlled").click();
  await card("Uncontrolled").click();
  await expect.poll(() => changes).toEqual([true, false, true, false]);
});

test("Backspace typed in a field inside a card does not dismiss it", async () => {
  const store = createNotificationStore({ initial: [{ id: "r", title: "Reply to Lena" }] });
  await render(
    <Center store={store}>
      <NotificationList>
        {(n) => (
          <Notification id={n.id}>
            <NotificationSummary>
              <NotificationTitle />
              <input aria-label="Reply" />
            </NotificationSummary>
          </Notification>
        )}
      </NotificationList>
    </Center>,
  );
  await open();
  const field = page.getByRole("textbox", { name: "Reply" });
  await field.click();
  await userEvent.keyboard("hi{Backspace}{Backspace}{Delete}");
  await expect.element(card("Reply to Lena")).toBeInTheDocument();
});

test("releasing a swipe that springs back does not expand the card", async () => {
  const store = createNotificationStore({ initial: [{ id: "s", title: "Swipe me", details: "Hidden details" }] });
  await render(<Center store={store} />);
  await open();
  const box = card("Swipe me").element().getBoundingClientRect();
  await commands.pointerDown("article", "Swipe me", 40, box.height / 2);
  await commands.pointerMove(50, 0, 20, 16);
  await commands.pointerUp();
  await new Promise((r) => setTimeout(r, 300));
  await expect
    .element(page.getByRole("button", { name: "Show more: Swipe me" }))
    .toHaveAttribute("aria-expanded", "false");
  // …and the next real click still works.
  await card("Swipe me").click();
  await expect
    .element(page.getByRole("button", { name: "Show more: Swipe me" }))
    .toHaveAttribute("aria-expanded", "true");
});

test("a programmatic dismiss mid-swipe wins: the card leaves and never springs back", async () => {
  const store = createNotificationStore({ initial: [{ id: "x", title: "Leaving" }] });
  await render(<Center store={store} />);
  await open();
  const box = card("Leaving").element().getBoundingClientRect();
  await commands.pointerDown("article", "Leaving", 40, box.height / 2);
  await commands.pointerMove(60, 0, 10, 16);
  store.get("x")?.dismiss(); // e.g. from a socket
  await commands.pointerMove(-60, 0, 10, 16); // keep dragging back: must be ignored
  await commands.pointerUp();
  await expect.element(card("Leaving")).not.toBeInTheDocument();
});

test("relative times move on: one shared clock while the panel is open", async () => {
  vi.useFakeTimers({ toFake: ["setInterval", "clearInterval", "Date"] });
  const store = createNotificationStore({ initial: [{ id: "t", title: "Timed", time: new Date() }] });
  await render(
    <Center store={store}>
      <NotificationList>
        {(n) => (
          <Notification id={n.id}>
            <NotificationSummary>
              <NotificationTitle />
              <NotificationTime />
            </NotificationSummary>
          </Notification>
        )}
      </NotificationList>
    </Center>,
  );
  await open();
  const time = () => document.querySelector("[data-nc-part='time']")?.textContent;
  expect(time()).toBe("now");
  vi.advanceTimersByTime(3 * 60_000);
  await expect.poll(time).toBe("3 minutes ago");
});

test("dismissing the last card announces the empty state", async () => {
  const store = createNotificationStore({ initial: [{ id: "only", title: "Only one" }] });
  await render(<Center store={store} />);
  await open();
  (card("Only one").element() as HTMLElement).focus();
  await userEvent.keyboard("{Delete}");
  await expect.element(page.getByRole("status").filter({ hasText: "You're all caught up" })).toBeVisible();
});

test("development warns when a card references a part it didn't render", async () => {
  const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
  const store = createNotificationStore({ initial: [{ id: "w", title: "No title part", description: "Body" }] });
  await render(
    <Center store={store}>
      <NotificationList>
        {(n) => (
          <Notification id={n.id}>
            <NotificationSummary>
              <NotificationDescription />
            </NotificationSummary>
          </Notification>
        )}
      </NotificationList>
    </Center>,
  );
  await open();
  await expect
    .poll(() => warn.mock.calls.map((c) => String(c[0])).join("\n"))
    .toMatch(/references #w-title, but <NotificationTitle> isn't rendered/);
});
