// THE STORE (layer 1)
// The list of notifications lives here, outside React, so anything can call notify(): a button, a timer, a fetch.
// React reads it later through useSyncExternalStore, which needs exactly getSnapshot and subscribe.
// No React in this file.

/** One notification. Layer 1 only needs an id and a title; later layers add fields. */
export type Notification = {
  id: string;
  title: string;
  description?: string;
};

/** What you pass to notify(): everything except the id, which the store makes up. */
export type NewNotification = Omit<Notification, "id">;

export type Store = {
  /** Add a notification at the top (newest first). Returns its new id. */
  notify(data: NewNotification): string;
  /** Remove one notification. */
  dismiss(id: string): void;
  /** The current list. Must return the same array until something changes. */
  getSnapshot(): readonly Notification[];
  /** Call `listener` on every change. Returns a function that stops listening. */
  subscribe(listener: () => void): () => void;
};

const makeId = () => {
  return crypto.randomUUID();
};
export function createStore(initial: NewNotification[] = []): Store {
  let items: Notification[] = initial.map((item) => ({
    id: makeId(),
    ...item,
  }));

  const listeners = new Set<() => void>();

  function setList(next: Notification[]) {
    items = next;
    for (const listener of listeners) listener();
  }

  return {
    notify: (data: NewNotification) => {
      const item = { id: makeId(), ...data };
      setList([item, ...items]);
      return item.id;
    }, // TODO
    dismiss: (id: string) => setList(items.filter((item) => item.id !== id)),
    getSnapshot: () => items,
    subscribe: (listener: () => void) => {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
  };
}
