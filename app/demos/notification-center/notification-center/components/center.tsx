// THE CENTER'S COMPONENTS (layer 1)
// The root, the bell, the panel and the list. They hold no logic: they read useCenter() and render.
// Radix Popover (`import { Popover } from "radix-ui"`) does the opening and closing: Root, Trigger, Portal, Content.
// Put data-nc on the bell and the panel so they get the tokens from tokens.css.

import { Popover } from "radix-ui";
import type * as React from "react";
import { BellIcon } from "../../demo-icons";
import { CenterContext, useCenter } from "../context";
import { useNotificationCenter } from "../hooks/use-notification-center";
import type { Store } from "../store";
import { NotificationCard } from "./notification";
/** The root. Runs useNotificationCenter(store), shares it through the context, wraps everything in Popover.Root. */
export function NotificationCenter({ store, children }: { store: Store; children: React.ReactNode }) {
  const center = useNotificationCenter(store);

  return (
    <CenterContext.Provider value={center}>
      <Popover.Root open={center.open} onOpenChange={center.setOpen}>
        {children}
      </Popover.Root>
      <span data-nc="" data-nc-part="announcer" aria-live="polite">
        {center.announcement}
      </span>
    </CenterContext.Provider>
  );
}

/** The bell: a Popover.Trigger showing the count. */
export function NotificationTrigger() {
  const center = useCenter();
  return (
    <Popover.Trigger data-nc="" data-nc-part="trigger" aria-label={`Notifications, ${center.items.length}`}>
      <BellIcon />
      <span data-nc-part="badge">{center.items.length}</span>
    </Popover.Trigger>
  );
}

/** The panel: Popover.Content holding whatever you put inside (heading, list). */
export function NotificationPanel({ children }: { children: React.ReactNode }) {
  const center = useCenter();
  if (!center.mounted) return null;
  return (
    <Popover.Portal forceMount>
      <Popover.Content
        forceMount
        aria-label="Notifications"
        ref={center.panelRef}
        data-nc=""
        data-nc-part="panel"
        {...center.roving.getContainerProps()}
        onEscapeKeyDown={center.onEscapeKeyDown}
      >
        {children}
      </Popover.Content>
    </Popover.Portal>
  );
}

/** The list: one <NotificationCard> per notification, keyed by id. */
export function NotificationList() {
  const center = useCenter();
  if (center.items.length > 0) {
    return (
      <ul data-nc-part="list">
        {center.items.map((item) => (
          <NotificationCard key={item.id} id={item.id} />
        ))}
      </ul>
    );
  } else {
    return <NotificationEmpty />;
  }
}
export function NotificationEmpty() {
  return <p data-nc-part="empty">You're All Cought Up</p>;
}
