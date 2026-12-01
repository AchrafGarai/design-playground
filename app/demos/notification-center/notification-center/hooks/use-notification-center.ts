// THE CENTER'S BRAIN (layer 1)
// One hook that holds what belongs to the whole center: the list (read from the store), whether the panel is open,
// and dismiss. No JSX: the components only display what this returns.

import { useRef, useState, useSyncExternalStore, type RefObject } from "react";
import type { Notification, Store } from "../store";
import { usePresence } from "./use-presence";

export type CenterState = {
  items: readonly Notification[];
  open: boolean;
  mounted: boolean;
  panelRef: RefObject<HTMLElement | null>;
  setOpen: (open: boolean) => void;
  dismiss: (id: string) => void;
  expandedId: string | null;
  toggleExpanded: (id: string) => void;
};

export function useNotificationCenter(store: Store): CenterState {
  // TODO: read the list from the store (React's useSyncExternalStore).
  const items = useSyncExternalStore(store.subscribe, store.getSnapshot, store.getSnapshot);
  // TODO: open / closed state for the panel.
  const [open, setOpen] = useState(false);
  const panelRef = useRef<HTMLElement>(null);
  const mounted = usePresence(open, panelRef);

  const [expandedId, setExpandedId] = useState<string | null>(null);

  const toggleExpanded = (id: string) => {
    if (id === expandedId) {
      setExpandedId(null);
    } else {
      setExpandedId(id);
    }
  };

  // TODO: dismiss(id) that removes it from the store.
  const dismiss = (id: string) => store.dismiss(id);
  return {
    open,
    mounted,
    panelRef,
    setOpen,
    items,
    dismiss,
    expandedId,
    toggleExpanded,
  };
}
