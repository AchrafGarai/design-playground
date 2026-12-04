// THE CENTER'S COMPONENTS (layer 1)
// The root, the bell, the panel and the list. They hold no logic: they read useCenter() and render.
// Radix Popover (`import { Popover } from "radix-ui"`) does the opening and closing: Root, Trigger, Content.
// Put data-nc on the bell and the panel so they get the tokens from tokens.css (and data-nc-theme for the theme).
// No portal: the panel renders next to the bell, so it inherits whatever theme its ancestors set.

import { Popover } from "radix-ui";
import * as React from "react";
import { readPx } from "~/lib/hooks/dom";
import { CenterContext, useCenter } from "../context";
import { type CenterOptions, useNotificationCenter } from "../hooks/use-notification-center";
import { BellIcon } from "../icons";
import type { Store } from "../store";
import { NotificationCard } from "./notification";

/** The theme attribute every data-nc element carries (tokens.css keys the shadcn mapping on it). */
function useThemeAttr() {
  const { theme } = useCenter();
  return { "data-nc-theme": theme === "default" ? undefined : theme };
}

/** The root. Runs useNotificationCenter(store), shares it through the context, wraps everything in Popover.Root. */
export function NotificationCenter({
  store,
  children,
  ...options
}: CenterOptions & {
  store: Store;
  children: React.ReactNode;
}) {
  const center = useNotificationCenter(store, options);

  return (
    <CenterContext.Provider value={center}>
      <Popover.Root open={center.open} onOpenChange={center.setOpen}>
        {children}
      </Popover.Root>
      <span
        data-nc=""
        data-nc-part="announcer"
        data-nc-theme={center.theme === "default" ? undefined : center.theme}
        aria-live="polite"
      >
        {center.announcement}
      </span>
    </CenterContext.Provider>
  );
}

/** The bell: a Popover.Trigger with the unread count in its name and on the badge. */
export function NotificationTrigger({ children }: { children?: React.ReactNode }) {
  const center = useCenter();
  const theme = useThemeAttr();
  return (
    <Popover.Trigger
      ref={center.triggerRef}
      data-nc=""
      data-nc-part="trigger"
      {...theme}
      aria-label={center.labels.trigger(center.unread)}
    >
      {children ?? (
        <>
          <BellIcon />
          <NotificationBadge />
        </>
      )}
    </Popover.Trigger>
  );
}

/** The unread count. Visual only: the count is already in the bell's name. Nothing at 0; "9+" past `max`. */
export function NotificationBadge({ max = 9 }: { max?: number }) {
  const center = useCenter();
  if (center.unread === 0) return null;
  return (
    // Re-keyed on each rise, so its ping (styles.css) plays once per new unread notification.
    <span key={center.ping} aria-hidden data-nc-part="badge" data-pinging={center.ping > 0 ? "" : undefined}>
      {center.unread > max ? `${max}+` : center.unread}
    </span>
  );
}

/** The panel: Popover.Content holding whatever you put inside (heading, list, Clear all). */
export function NotificationPanel({
  children,
  side = "bottom",
  align = "center",
}: {
  children: React.ReactNode;
  side?: "bottom" | "top";
  align?: "start" | "center" | "end";
}) {
  const center = useCenter();
  const theme = useThemeAttr();
  const hint = React.useId();
  const { placed, entered, onPlaced } = center.entrance;
  // The collision padding is a token: read it once per open, before Radix positions the panel.
  const [collisionPadding, setCollisionPadding] = React.useState(0);
  React.useLayoutEffect(() => {
    if (center.mounted) setCollisionPadding(readPx(center.triggerRef.current, "--nc-collision-padding"));
  }, [center.mounted, center.triggerRef]);

  if (!center.mounted) return null;
  const count = center.items.length;
  return (
    <Popover.Content
      forceMount
      side={side}
      align={align}
      avoidCollisions
      collisionPadding={collisionPadding}
      role="region"
      tabIndex={-1}
      aria-label={count ? `${center.labels.panel}, ${count}` : center.labels.panel}
      aria-describedby={count ? hint : undefined}
      ref={center.panelRef}
      data-nc=""
      data-nc-part="panel"
      {...theme}
      data-empty={count ? undefined : ""}
      data-sonar=""
      data-placed={placed ? "" : undefined}
      data-entered={entered ? "" : undefined}
      {...center.roving.getContainerProps()}
      // Focus lands on the panel itself, not the first card: the first arrow key moves into the list.
      onOpenAutoFocus={(e) => {
        e.preventDefault();
        center.panelRef.current?.focus({ preventScroll: true });
      }}
      // Radix's PopperContent fires onPlaced once positioned; Popover passes it through but doesn't type it.
      {...({ onPlaced } as object)}
      onEscapeKeyDown={center.onEscapeKeyDown}
    >
      <span id={hint} data-nc-part="hint">
        {center.labels.keyboardHint}
      </span>
      {children}
    </Popover.Content>
  );
}

/** The list: one <NotificationCard> per notification, keyed by id. The empty state when there are none. */
export function NotificationList() {
  const center = useCenter();
  if (center.items.length > 0) {
    return (
      <ul data-nc-part="list" style={{ "--nc-count": center.items.length } as React.CSSProperties}>
        {center.items.map((item) => (
          <NotificationCard key={item.id} id={item.id} />
        ))}
      </ul>
    );
  } else {
    return <NotificationEmpty />;
  }
}

/** A status, so removing the last card one by one is announced too. */
export function NotificationEmpty({ children }: { children?: React.ReactNode }) {
  return (
    <p role="status" data-nc-part="empty">
      {children ?? "You're all caught up"}
    </p>
  );
}

export function NotificationClearAll() {
  const center = useCenter();
  // Nothing left to clear (empty, or every card already leaving): no button.
  if (center.items.every((item) => center.dismissing.has(item.id))) return null;
  return (
    <button type="button" data-nc-part="clear-all" onClick={center.dismissAll}>
      {center.labels.dismissAll}
    </button>
  );
}
