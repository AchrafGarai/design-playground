// THE CENTER'S COMPONENTS (layer 1)
// The root, the bell, the panel and the list. They hold no logic: they read useCenter() and render.
// Radix Popover (`import { Popover } from "radix-ui"`) does the opening and closing: Root, Trigger, Portal, Content.
// Put data-nc on the bell and the panel so they get the tokens from tokens.css.

import type * as React from "react";
import type { Store } from "../store";

/** The root. Runs useNotificationCenter(store), shares it through the context, wraps everything in Popover.Root. */
export function NotificationCenter({ store, children }: { store: Store; children: React.ReactNode }) {
  // TODO: run the hook, provide the context, wrap children in Popover.Root (open / onOpenChange).
  void store;
  return <>{children}</>;
}

/** The bell: a Popover.Trigger showing the count. */
export function NotificationTrigger() {
  // TODO: a button with the bell icon (BellIcon from ../../demo-icons) and the number of notifications.
  return null;
}

/** The panel: Popover.Content holding whatever you put inside (heading, list). */
export function NotificationPanel({ children }: { children: React.ReactNode }) {
  // TODO: Popover.Portal + Popover.Content around children.
  void children;
  return null;
}

/** The list: one <NotificationCard> per notification, keyed by id. */
export function NotificationList() {
  // TODO: read items from useCenter() and render a <ul> of <NotificationCard id={…} />.
  return null;
}
