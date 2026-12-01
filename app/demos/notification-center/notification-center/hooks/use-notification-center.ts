// THE CENTER'S BRAIN (layer 1)
// One hook that holds what belongs to the whole center: the list (read from the store), whether the panel is open,
// and dismiss. No JSX: the components only display what this returns.

import { useState, useSyncExternalStore } from "react";
import type { Notification, Store } from "../store";

export type CenterState = {
  items: readonly Notification[];
  open: boolean;
  setOpen: (open: boolean) => void;
  dismiss: (id: string) => void;
};

/** Placeholder so the demo runs before the hook exists. Delete once the hook returns real state. */
export const PLACEHOLDER_CENTER: CenterState = {
  items: [],
  open: false,
  setOpen: () => {},
  dismiss: () => {},
};

export function useNotificationCenter(store: Store): CenterState {
  // TODO: read the list from the store (React's useSyncExternalStore).
  const items = useSyncExternalStore(store.subscribe, store.getSnapshot, store.getSnapshot);
  // TODO: open / closed state for the panel.
  const [open, setOpen] = useState(false);
  // TODO: dismiss(id) that removes it from the store.
  const dismiss = (id: string) => store.dismiss(id);
  return {
    open,
    setOpen,
    items,
    dismiss,
  };
}
