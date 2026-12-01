// THE STORE (layer 1)
// The list of notifications lives here, outside React, so anything can call notify(): a button, a timer, a fetch.
// React reads it later through useSyncExternalStore, which needs exactly getSnapshot and subscribe.
// No React in this file.

/** One notification. Layer 1 only needs an id and a title; later layers add fields. */
export type Notification = {
  id: string;
  title: string;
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

/** Placeholder snapshot so the demo runs before the store exists. Delete once getSnapshot is real. */
const PLACEHOLDER_LIST: readonly Notification[] = [];

export function createStore(initial: NewNotification[] = []): Store {
  // TODO: hold the list (give each initial item an id) and a set of listeners.
  // TODO: every change makes a NEW array, then calls every listener.
  void initial;
  return {
    notify: () => "", // TODO
    dismiss: () => {}, // TODO
    getSnapshot: () => PLACEHOLDER_LIST, // TODO
    subscribe: () => () => {}, // TODO
  };
}
