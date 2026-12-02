// THE CENTER'S BRAIN (layer 1)
// One hook that holds what belongs to the whole center: the list (read from the store), whether the panel is open,
// and dismiss. No JSX: the components only display what this returns.

import { type RefObject, useEffect, useRef, useState, useSyncExternalStore } from "react";
import type { Notification, Store } from "../store";
import { usePresence } from "./use-presence";
import { useRovingFocus } from "./use-roving-focus";

export type CenterState = {
  items: readonly Notification[];
  open: boolean;
  mounted: boolean;
  panelRef: RefObject<HTMLDivElement | null>;
  setOpen: (open: boolean) => void;
  dismiss: (id: string) => void;
  expandedId: string | null;
  toggleExpanded: (id: string) => void;
  roving: ReturnType<typeof useRovingFocus>;
  onEscapeKeyDown: (e: KeyboardEvent) => void;
  announcement: string;
};

export function useNotificationCenter(store: Store): CenterState {
  // TODO: read the list from the store (React's useSyncExternalStore).
  const items = useSyncExternalStore(store.subscribe, store.getSnapshot, store.getSnapshot);
  // TODO: open / closed state for the panel.
  const [open, setOpen] = useState(false);
  const [announcement, setAnnouncement] = useState("");

  const panelRef = useRef<HTMLDivElement>(null);
  const mounted = usePresence(open, panelRef);

  const roving = useRovingFocus(items.map((item) => item.id));

  const [expandedId, setExpandedId] = useState<string | null>(null);

  const prevCount = useRef(items.length);

  useEffect(() => {
    if (items.length > prevCount.current) setAnnouncement(`New Notification: ${items[0]?.title}`);
    prevCount.current = items.length;
  }, [items]);

  const toggleExpanded = (id: string) => {
    if (id === expandedId) {
      setExpandedId(null);
    } else {
      setExpandedId(id);
    }
  };

  // TODO: dismiss(id) that removes it from the store.
  const dismiss = (id: string) => {
    const i = items.findIndex((item) => item.id === id);
    if (items.length === 1) {
      panelRef.current?.focus();
    } else {
      const target = items[i + 1] ?? items[i - 1];
      if (target) roving.focus(target.id);
    }

    store.dismiss(id);
  };

  const onEscapeKeyDown = (e: KeyboardEvent) => {
    if (expandedId !== null) {
      e.preventDefault();
      setExpandedId(null);
    }
  };

  return {
    open,
    mounted,
    panelRef,
    setOpen,
    items,
    dismiss,
    expandedId,
    toggleExpanded,
    roving,
    onEscapeKeyDown,
    announcement,
  };
}
