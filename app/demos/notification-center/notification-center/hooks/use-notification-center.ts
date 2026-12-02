// THE CENTER'S BRAIN (layer 1)
// One hook that holds what belongs to the whole center: the list (read from the store), whether the panel is open,
// and dismiss. No JSX: the components only display what this returns.

import { type RefObject, useEffect, useRef, useState, useSyncExternalStore } from "react";
import type { Notification, Store } from "../store";
import type { DismissInfo } from "../types";
import { useControllableState } from "./use-controllable-state";
import { usePresence } from "./use-presence";
import { useRovingFocus } from "./use-roving-focus";

export type CenterState = {
  items: readonly Notification[];
  open: boolean;
  mounted: boolean;
  panelRef: RefObject<HTMLDivElement | null>;
  setOpen: (open: boolean) => void;
  dismiss: (id: string, info?: DismissInfo) => void;
  expandedId: string | null;
  toggleExpanded: (id: string) => void;
  roving: ReturnType<typeof useRovingFocus>;
  onEscapeKeyDown: (e: KeyboardEvent) => void;
  announcement: string;
  /** Goes up by one each time a notification arrives: the badge pings on every change (0 = no ping yet). */
  ping: number;
  dismissing: ReadonlyMap<string, DismissInfo>;
  finishDismiss: (id: string) => void;
  dismissAll: () => void;
};

type Options = {
  expanded?: string | null;
  onExpandedChange?: (id: string | null) => void;
};

export function useNotificationCenter(store: Store, options: Options = {}): CenterState {
  // TODO: read the list from the store (React's useSyncExternalStore).
  const items = useSyncExternalStore(store.subscribe, store.getSnapshot, store.getSnapshot);
  // TODO: open / closed state for the panel.
  const [open, setOpen] = useState(false);
  const [announcement, setAnnouncement] = useState("");
  const [ping, setPing] = useState(0);
  const [dismissing, setDismissing] = useState(() => new Map<string, DismissInfo>());

  const panelRef = useRef<HTMLDivElement>(null);
  const mounted = usePresence(open, panelRef);

  const roving = useRovingFocus(items.map((item) => item.id));

  const [expandedId, setExpandedId] = useControllableState<string | null>({
    value: options.expanded,
    defaultValue: null,
    onChange: options.onExpandedChange,
  });

  const prevCount = useRef(items.length);

  useEffect(() => {
    if (items.length > prevCount.current) {
      setAnnouncement(`New Notification: ${items[0]?.title}`);
      setPing((n) => n + 1);
    }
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
  const dismiss = (id: string, info: DismissInfo = { via: "button" }) => {
    const i = items.findIndex((item) => item.id === id);
    if (items.length === 1) {
      panelRef.current?.focus();
    } else {
      const target = items[i + 1] ?? items[i - 1];
      if (target) roving.focus(target.id);
    }

    if (id === expandedId) setExpandedId(null);
    setDismissing((prev) => new Map(prev).set(id, info));
  };

  const dismissAll = () => {
    panelRef.current?.focus();
    setDismissing((prev) => {
      const next = new Map(prev);
      items.forEach((item, index) => {
        next.set(item.id, {
          order: index,
          via: "all",
        });
      });
      return next;
    });
  };

  const onEscapeKeyDown = (e: KeyboardEvent) => {
    if (expandedId !== null) {
      e.preventDefault();
      setExpandedId(null);
    }
  };

  const finishDismiss = (id: string) => {
    store.dismiss(id);
    setDismissing((prev) => {
      const next = new Map(prev);
      next.delete(id);
      return next;
    });
    if (expandedId === id) setExpandedId(null);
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
    ping,
    dismissing,
    finishDismiss,
    dismissAll,
  };
}
