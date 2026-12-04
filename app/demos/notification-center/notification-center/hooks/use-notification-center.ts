// THE CENTER'S BRAIN (layer 1)
// One hook that holds what belongs to the whole center: the list (read from the store), whether the panel is open,
// and dismiss. No JSX: the components only display what this returns.
// Each concern is its own reusable hook (presence, entrance, unread, announcer, rise, roving focus, controllable
// state); this one only composes them and adds what is specific to a notification center.

import { type RefObject, useRef, useState, useSyncExternalStore } from "react";
import { useAnnouncer } from "~/lib/hooks/use-announcer";
import { useControllableState } from "~/lib/hooks/use-controllable-state";
import { useEntrance } from "~/lib/hooks/use-entrance";
import { usePresence } from "~/lib/hooks/use-presence";
import { useRise } from "~/lib/hooks/use-rise";
import { useRovingFocus } from "~/lib/hooks/use-roving-focus";
import { defaultLabels } from "../labels";
import type { Notification, Store } from "../store";
import type { DismissInfo, NotificationLabels } from "../types";
import { useUnread } from "./use-unread";

/** "default" is the portfolio look; "shadcn" maps every colour to the host project's shadcn theme (tokens.css). */
export type NotificationTheme = "default" | "shadcn";

export type CenterState = {
  items: readonly Notification[];
  open: boolean;
  mounted: boolean;
  panelRef: RefObject<HTMLDivElement | null>;
  triggerRef: RefObject<HTMLButtonElement | null>;
  setOpen: (open: boolean) => void;
  dismiss: (id: string, info?: DismissInfo) => void;
  expandedId: string | null;
  toggleExpanded: (id: string) => void;
  roving: ReturnType<typeof useRovingFocus>;
  onEscapeKeyDown: (e: KeyboardEvent) => void;
  announcement: string;
  /** Goes up by one each time the unread count rises while the panel is closed: the badge pings. 0 = no ping yet. */
  ping: number;
  dismissing: ReadonlyMap<string, DismissInfo>;
  finishDismiss: (id: string) => void;
  dismissAll: () => void;
  unread: number;
  isUnread: (id: string) => boolean;
  entrance: ReturnType<typeof useEntrance>;
  labels: NotificationLabels;
  theme: NotificationTheme;
  store: Store;
};

export type CenterOptions = {
  expanded?: string | null;
  onExpandedChange?: (id: string | null) => void;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  labels?: Partial<NotificationLabels>;
  theme?: NotificationTheme;
};

export function useNotificationCenter(store: Store, options: CenterOptions = {}): CenterState {
  const items = useSyncExternalStore(store.subscribe, store.getSnapshot, store.getSnapshot);
  const labels = { ...defaultLabels, ...options.labels };

  const [open, setOpen] = useControllableState<boolean>({
    value: options.open,
    defaultValue: options.defaultOpen ?? false,
    onChange: options.onOpenChange,
  });
  const [dismissing, setDismissing] = useState(() => new Map<string, DismissInfo>());

  const panelRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const mounted = usePresence(open, panelRef);
  const entrance = useEntrance(panelRef, mounted);
  const { unread, isUnread } = useUnread(store, items, open, mounted);
  // The badge pings when something new arrives while you're not looking (opening clears it anyway).
  const ping = useRise(unread, !open);
  const { announcement, say } = useAnnouncer(items, {
    one: (item) => labels.announce(item),
    many: (count) => labels.announceMany(count),
  });

  const roving = useRovingFocus(items.map((item) => item.id));

  const [expandedId, setExpandedId] = useControllableState<string | null>({
    value: options.expanded,
    defaultValue: null,
    onChange: options.onExpandedChange,
  });

  const toggleExpanded = (id: string) => {
    if (id === expandedId) {
      setExpandedId(null);
    } else {
      setExpandedId(id);
    }
  };

  // Cards still on the way out don't count: focus never moves to one that's leaving.
  const staying = (except?: string) => items.filter((item) => item.id !== except && !dismissing.has(item.id));

  const dismiss = (id: string, info: DismissInfo = { via: "button" }) => {
    const rest = staying(id);
    if (rest.length === 0) {
      panelRef.current?.focus();
    } else {
      const i = items.findIndex((item) => item.id === id);
      const target = items.slice(i + 1).find((item) => rest.includes(item)) ?? rest[rest.length - 1];
      if (target) roving.focus(target.id);
    }

    if (id === expandedId) setExpandedId(null);
    setDismissing((prev) => new Map(prev).set(id, info));
  };

  // After Clear all, "All notifications cleared" is announced once the last card has actually gone.
  const clearing = useRef(false);
  const dismissAll = () => {
    panelRef.current?.focus();
    clearing.current = true;
    if (expandedId !== null) setExpandedId(null);
    setDismissing((prev) => {
      const next = new Map(prev);
      staying().forEach((item, index) => {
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
    if (clearing.current && store.getSnapshot().length === 0) {
      clearing.current = false;
      say(() => labels.cleared);
    }
  };

  return {
    open,
    mounted,
    panelRef,
    triggerRef,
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
    unread,
    isUnread,
    entrance,
    labels,
    theme: options.theme ?? "default",
    store,
  };
}
