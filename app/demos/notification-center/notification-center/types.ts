// Types the ready-made files need (labels.ts, hooks/use-exit.ts). They used to live in api.d.ts and
// hooks/use-dismissal.ts, which are gone (see the archive/notification-center-v1 branch).
import type * as React from "react";

/** Every user-facing string. Layer 5 (accessibility) wires these in. */
export interface NotificationLabels {
  /** The bell's accessible name, e.g. "Notifications, 3 unread". */
  trigger: (unread: number) => string;
  panel: string;
  dismiss: string;
  dismissAll: string;
  /** The disclosure button's name. Its state is aria-expanded, so there is no separate "collapse" label. */
  expand: string;
  empty: string;
  /** Polite announcement when one notification arrives. */
  announce: (data: { title: React.ReactNode; source?: string }) => string;
  /** Announced instead when several arrive at once, e.g. "20 new notifications". */
  announceMany: (count: number) => string;
  /** Announced after dismiss-all. */
  cleared: string;
  /** Read as part of an unread card's description. */
  unread: string;
  /** The expanded action row's group label, e.g. "Actions for Build failed". */
  actions: (title: string) => string;
  /** Panel description: how to move through cards with the keyboard. */
  keyboardHint: string;
}

/** Why a card is leaving: drives its exit (a swipe keeps its velocity, Clear all staggers by order). Layer 7. */
export interface DismissInfo {
  via: "swipe" | "button" | "key" | "action" | "all";
  /** Position in a Clear all, for the stagger. */
  order?: number;
  /** Release velocity, px/ms along the swipe direction (swipe only). */
  velocity?: number;
}
