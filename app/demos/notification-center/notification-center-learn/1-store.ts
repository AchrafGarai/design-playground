// 1 · THE STORE
// The list of notifications lives here, outside React. That's what lets you call notify() from anywhere (a button,
// a fetch callback, a timer) without passing props around. React components "subscribe" to it and re-render when it
// changes. There is no React in this file (only one type, below).

import type { ReactNode } from "react";

// ─── BLOCK 1: What a notification looks like ───
// A type is a description of an object's shape. Every notification has an id and a title; the rest is optional.
// `details` is what's shown when a card is expanded: a ReactNode, meaning anything React can render (text, JSX).

export type Notification = {
  id: string;
  title: string;
  description?: string;
  details?: ReactNode;
  /** An image URL for the avatar. Without one, the card shows the title's initials. */
  avatar?: string;
};

/** What you pass to notify(): everything except the id, which the store makes up. */
export type NewNotification = Omit<Notification, "id">;

// ─── BLOCK 2: Making ids ───
// Each card needs a unique id so React can tell the cards apart, and so we can say "dismiss THIS one".
// A counter plus the current time is unique enough for one page.

let counter = 0;
function makeId() {
  counter = counter + 1;
  return `learn-${Date.now()}-${counter}`;
}

// ─── BLOCK 3: The store itself ───
// The store holds two things: the current list, and a set of "listeners" (functions to call when the list changes).
// Every change replaces the list with a NEW array, never edits the old one. React compares old and new by
// reference, so a new array is how it knows something changed.

export function createStore(initial: NewNotification[] = []) {
  let list: Notification[] = initial.map((item) => ({ ...item, id: makeId() }));
  const listeners = new Set<() => void>();

  /** Replace the list, then tell every subscriber. */
  function setList(next: Notification[]) {
    list = next;
    for (const listener of listeners) {
      listener();
    }
  }

  return {
    /** Add a notification at the top (newest first). */
    notify(data: NewNotification) {
      const item = { ...data, id: makeId() };
      setList([item, ...list]);
      return item.id;
    },

    /** Remove one notification. */
    dismiss(id: string) {
      setList(list.filter((item) => item.id !== id));
    },

    /** Remove them all. */
    dismissAll() {
      setList([]);
    },

    // ─── BLOCK 4: The two functions React needs ───
    // React's useSyncExternalStore hook (used in 3-use-center.ts) asks for exactly these two:
    // getSnapshot returns the current list; subscribe registers a function to call on change and returns a
    // function that unregisters it (React calls that when the component goes away).

    getSnapshot() {
      return list;
    },

    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
  };
}

export type Store = ReturnType<typeof createStore>;

// ─── How this connects ───
// The demo page calls createStore() once and passes the store to <LearnCenter store={store}> (5-components.tsx).
// 3-use-center.ts reads the list from it with useSyncExternalStore and calls dismiss() / dismissAll().
// The "Send notification" button on the demo page calls store.notify().
