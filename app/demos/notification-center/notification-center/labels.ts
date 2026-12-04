// Default strings. Every one can be overridden through the `labels` option (localisation, tone).

import { text } from "~/lib/hooks/dom";
import type { NotificationLabels } from "./types";

export const defaultLabels: NotificationLabels = {
  trigger: (n) => (n ? `Notifications, ${n} unread` : "Notifications"),
  panel: "Notifications",
  dismiss: "Dismiss",
  dismissAll: "Clear all",
  expand: "Show more",
  empty: "No notifications",
  announce: (d) => `New${d.source ? ` from ${d.source}` : ""}: ${text(d.title)}`,
  announceMany: (n) => `${n} new notifications`,
  cleared: "All notifications cleared",
  unread: "Unread",
  actions: (title) => (title ? `Actions for ${title}` : "Actions"),
  keyboardHint: "Use the up and down arrow keys to move between notifications. Delete dismisses one.",
};
