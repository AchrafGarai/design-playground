// The notification store: a tiny external store (useSyncExternalStore-compatible) behind notify().
// Newest first. No React in here, so notify() works from fetch handlers, sockets, anywhere.
import type {
  NotificationData,
  NotificationHandle,
  NotificationId,
  NotificationStore,
  NotificationStoreOptions,
} from "./api";

export type StoredNotification = NotificationData & { id: NotificationId; unread: boolean };

type ExpandHandler = (id: NotificationId, expanded: boolean) => void;

/** Internal hooks the React layer uses to drive expand/collapse from a handle. A set, not a single slot: several
 *  centers can share one store (the default store is global) without overwriting or unsetting each other. */
export interface StoreInternals {
  subscribeExpand: (handler: ExpandHandler) => () => void;
  expand: ExpandHandler;
}

let counter = 0;
const nextId = () => `nc-${Date.now().toString(36)}-${(counter++).toString(36)}`;

export function createNotificationStore(
  options: NotificationStoreOptions = {},
): NotificationStore & { internals: StoreInternals } {
  const limit = options.limit ?? 50;
  let items: StoredNotification[] = (options.initial ?? []).map((d) => ({
    ...d,
    id: d.id ?? nextId(),
    unread: d.unread ?? true,
  }));
  const listeners = new Set<() => void>();
  const expandHandlers = new Set<ExpandHandler>();
  const internals: StoreInternals = {
    subscribeExpand(handler) {
      expandHandlers.add(handler);
      return () => void expandHandlers.delete(handler);
    },
    expand(id, value) {
      for (const h of expandHandlers) h(id, value);
    },
  };

  const emit = () => {
    for (const l of listeners) l();
  };
  const set = (next: StoredNotification[]) => {
    items = next.slice(0, limit);
    emit();
  };

  const handle = (id: NotificationId): NotificationHandle => ({
    id,
    update: (patch) => set(items.map((n) => (n.id === id ? { ...n, ...patch, id } : n))),
    dismiss: () => store.dismiss(id),
    expand: () => internals.expand(id, true),
    collapse: () => internals.expand(id, false),
    markRead: () => set(items.map((n) => (n.id === id ? { ...n, unread: false } : n))),
  });

  const store = {
    internals,
    notify(data: NotificationData) {
      const id = data.id ?? nextId();
      const existing = items.find((n) => n.id === id);
      if (existing) set(items.map((n) => (n.id === id ? { ...n, ...data, id, unread: data.unread ?? n.unread } : n)));
      else set([{ ...data, id, unread: data.unread ?? true }, ...items]);
      return handle(id);
    },
    dismiss(id: NotificationId) {
      if (items.some((n) => n.id === id)) set(items.filter((n) => n.id !== id));
    },
    dismissAll() {
      if (items.length) set([]);
    },
    markAllRead() {
      if (items.some((n) => n.unread)) set(items.map((n) => ({ ...n, unread: false })));
    },
    get(id: NotificationId) {
      return items.some((n) => n.id === id) ? handle(id) : undefined;
    },
    getSnapshot: () => items,
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
  };
  return store;
}

/** Global, like Sonner's: `notify()` writes here. Pass your own `store` to a center for isolation. */
export const defaultStore = createNotificationStore();

export const notify = Object.assign((data: NotificationData) => defaultStore.notify(data), {
  dismiss: defaultStore.dismiss,
  dismissAll: defaultStore.dismissAll,
});
