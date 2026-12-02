// THE STORE (layer 1)
// The list of notifications lives here, outside React, so anything can call notify(): a button, a timer, a fetch.
// React reads it later through useSyncExternalStore, which needs exactly getSnapshot and subscribe.
// No React at runtime in this file (only types, for the fields that hold rendered content).
import type { ReactNode } from "react";

/** A button a notification offers: the quick action on the card, or one of the expanded card's actions. */
export type NotificationAction = {
  label: string;
  /** Icon-only quick actions still need `label`: it becomes the accessible name. */
  icon?: ReactNode;
  variant?: "default" | "ghost" | "danger";
  /** True: the card is dismissed after onSelect runs. */
  dismissOnSelect?: boolean;
  onSelect?: (id: string) => void | Promise<void>;
};

/** One notification. */
export type Notification = {
  id: string;
  title: string;
  /** One line in the collapsed card, clamped; the card expands when it's cut off. */
  description?: string;
  /** Only shown in the expanded card. */
  details?: ReactNode;
  /** An image, with what it shows. No src (or a failed load) shows the source's initials. */
  avatar?: { src?: string; alt?: string; fallback?: ReactNode };
  /** Who or what it's from ("GitHub", "Lena Ortiz"): the avatar's initials and the announcement. */
  source?: string;
  /** Shown relative ("2 minutes ago"). */
  time?: Date;
  /** The side action on the collapsed card, shown on hover and focus. */
  quickAction?: NotificationAction;
  /** The action row in the expanded card. */
  actions?: NotificationAction[];
  /** Default true. Unread notifications count on the badge and carry a dot. */
  unread?: boolean;
};

/** What you pass to notify(): everything except the id, which the store makes up. */
export type NewNotification = Omit<Notification, "id">;

export type Store = {
  /** Add a notification at the top (newest first). Returns its new id. */
  notify(data: NewNotification): string;
  /** Change some fields of a notification that's already there (a build that finished, a new message count). */
  update(id: string, patch: Partial<NewNotification>): void;
  /** Remove one notification. */
  dismiss(id: string): void;
  /** Mark everything as read: the badge clears. */
  markAllRead(): void;
  /** The current list. Must return the same array until something changes. */
  getSnapshot(): readonly Notification[];
  /** Call `listener` on every change. Returns a function that stops listening. */
  subscribe(listener: () => void): () => void;
};

/** The oldest notifications are dropped past this many, so a chatty source can't grow the list forever. */
const LIMIT = 50;

const makeId = () => {
  return crypto.randomUUID();
};

export function createStore(initial: NewNotification[] = []): Store {
  let items: Notification[] = initial.map((item) => ({
    id: makeId(),
    unread: true,
    ...item,
  }));

  const listeners = new Set<() => void>();

  function setList(next: Notification[]) {
    items = next;
    for (const listener of listeners) listener();
  }

  return {
    notify: (data: NewNotification) => {
      const item = { id: makeId(), unread: true, ...data };
      setList([item, ...items].slice(0, LIMIT));
      return item.id;
    },
    update: (id, patch) => {
      if (!items.some((item) => item.id === id)) return;
      setList(items.map((item) => (item.id === id ? { ...item, ...patch } : item)));
    },
    dismiss: (id: string) => setList(items.filter((item) => item.id !== id)),
    markAllRead: () => {
      if (!items.some((item) => item.unread)) return; // nothing changes: keep the same array (and no re-render)
      setList(items.map((item) => (item.unread ? { ...item, unread: false } : item)));
    },
    getSnapshot: () => items,
    subscribe: (listener: () => void) => {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
  };
}
