// Default strings. Every one can be overridden through the `labels` option (localisation, tone).
import type { NotificationLabels } from "./api";
import { text } from "./lib/dom";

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
