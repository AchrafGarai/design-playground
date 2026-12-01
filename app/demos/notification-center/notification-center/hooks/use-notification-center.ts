// The center's headless hook: the bell, the badge, the panel and the list. Composes the focused hooks next to it;
// <NotificationCenter> adds Radix positioning on top. Read top to bottom: state, then behaviour, then prop getters.
import * as React from "react";
import type { UseNotificationCenterOptions } from "../api";
import { defaultLabels } from "../labels";
import { settled } from "../lib/dom";
import { mergeProps } from "../lib/merge-props";
import { defaultStore, type StoredNotification } from "../store";
import { useAnnouncer } from "./use-announcer";
import { useDismissal } from "./use-dismissal";
import { useExpansion } from "./use-expansion";
import { usePresence } from "./use-presence";
import { useRovingFocus } from "./use-roving-focus";

type Props = Record<string, unknown>;

/** The server (and first hydration pass) always sees an empty list: no mismatch if a global store is pre-filled. */
const EMPTY: readonly StoredNotification[] = [];
const getServerSnapshot = () => EMPTY;

export function useNotificationCenter(options: UseNotificationCenterOptions = {}) {
  /* ── Options ── */
  const store = (options.store ?? defaultStore) as typeof defaultStore;
  const labels = { ...defaultLabels, ...options.labels };
  const expandMode = options.expandMode ?? "single";
  const markReadOnOpen = options.markReadOnOpen ?? true;
  const swipeDirection = options.swipeDirection ?? "right";

  /* ── The list (an external store, so notify() works from anywhere) ── */
  const items = React.useSyncExternalStore(
    store.subscribe,
    store.getSnapshot,
    getServerSnapshot,
  ) as readonly StoredNotification[];
  const itemsRef = React.useRef(items);
  itemsRef.current = items;

  /* ── Open / closed: uncontrolled by default, `open` takes over ── */
  const [openState, setOpenState] = React.useState(options.defaultOpen ?? false);
  const open = options.open ?? openState;
  const onOpenChange = options.onOpenChange;
  /** Set when the panel closes because of an outside click: then focus stays where the user put it. */
  const interactedOutside = React.useRef(false);
  const setOpen = React.useCallback(
    (next: boolean) => {
      if (next) interactedOutside.current = false;
      setOpenState(next);
      onOpenChange?.(next);
    },
    [onOpenChange],
  );
  const panelRef = React.useRef<HTMLDivElement>(null);
  const triggerRef = React.useRef<HTMLButtonElement>(null);
  /** The panel stays mounted while its close transition runs, so reopening mid-close reverses it. */
  const mounted = usePresence(open, panelRef);

  /* ── Opening choreography: placed (Radix positioned it, maybe flipped) → entered (the cascade has played) ── */
  const [placed, setPlaced] = React.useState(false);
  const [entered, setEntered] = React.useState(false);
  React.useEffect(() => {
    if (!mounted) setPlaced(false);
  }, [mounted]);
  React.useEffect(() => {
    setEntered(false);
    if (!placed) return;
    const el = panelRef.current;
    if (!el) return;
    let cancelled = false;
    settled(el).then(() => {
      if (!cancelled) setEntered(true);
    });
    return () => {
      cancelled = true;
    };
  }, [placed]);
  /** Set by <NotificationPanel sonar>: the ring on the bell and the cascade read it. */
  const [sonar, setSonar] = React.useState(true);

  /* ── Unread: opening clears the badge; cards keep their dot until the panel closes ── */
  const [seen, setSeen] = React.useState<ReadonlySet<string>>(() => new Set());
  React.useEffect(() => {
    if (!open || !markReadOnOpen) return;
    const unreadIds = store.getSnapshot().filter((n) => n.unread);
    if (!unreadIds.length) return;
    setSeen((prev) => new Set([...prev, ...unreadIds.map((n) => n.id)]));
    store.markAllRead();
  }, [open, markReadOnOpen, store]);
  React.useEffect(() => {
    if (!mounted) setSeen(new Set());
  }, [mounted]);
  const unread = items.filter((n) => n.unread).length;

  /** Badge ping: the unread count went up while the panel was closed. */
  const [pinging, setPinging] = React.useState(false);
  const prevUnread = React.useRef(unread);
  React.useEffect(() => {
    if (unread > prevUnread.current && !open) setPinging(true);
    prevUnread.current = unread;
  }, [unread, open]);

  /* ── Behaviour, one hook per concern ── */
  const expansion = useExpansion(itemsRef, expandMode);
  React.useEffect(() => store.internals.subscribeExpand(expansion.requestExpanded), [store, expansion.requestExpanded]);
  const roving = useRovingFocus(items, itemsRef);
  const { announcement, say } = useAnnouncer(items, labels);
  const cleared = labels.cleared;
  const dismissal = useDismissal({
    store,
    itemsRef,
    summaries: roving.summaries,
    panelRef,
    setActiveId: roving.setActiveId,
    focusItem: roving.focusItem,
    requestExpanded: expansion.requestExpanded,
    onClearedAll: React.useCallback(() => say(() => cleared), [say, cleared]),
  });

  /** Escape collapses before it closes: the focused card if it's open, else the first open one. */
  const onEscapeKeyDown = (event: KeyboardEvent) => {
    const focusedCard = (document.activeElement as HTMLElement | null)?.closest("[data-nc-part='notification']");
    const isOpen = (id: string) => expansion.isExpanded(id);
    const focused = items.find(
      (n) =>
        isOpen(n.id) && roving.summaries.current.get(n.id)?.closest("[data-nc-part='notification']") === focusedCard,
    );
    const target = focused ?? items.find((n) => isOpen(n.id));
    if (!target) return;
    event.preventDefault();
    expansion.requestExpanded(target.id, false);
    roving.focusItem(target.id);
  };

  /* ── Prop getters ── */
  const baseId = React.useId();
  const ids = { trigger: `${baseId}-trigger`, panel: `${baseId}-panel`, hint: `${baseId}-hint` };
  const state = open ? "open" : "closed";

  const getTriggerProps = (props?: Props) =>
    mergeProps(
      {
        ref: triggerRef,
        id: ids.trigger,
        type: "button" as const,
        "aria-label": labels.trigger(unread),
        "aria-expanded": open,
        "aria-controls": mounted ? ids.panel : undefined,
        "data-nc": "",
        "data-nc-part": "trigger",
        "data-state": state,
        "data-sonar": sonar ? "" : undefined,
        onClick: () => setOpen(!open),
      },
      props,
    );

  const getBadgeProps = (props?: Props, { ping = true }: { ping?: boolean } = {}) =>
    mergeProps(
      {
        "aria-hidden": true,
        "data-nc-part": "badge",
        "data-count": String(unread),
        "data-pinging": ping && pinging ? "" : undefined,
        onAnimationEnd: () => setPinging(false),
      },
      props,
    );

  const getPanelProps = (props?: Props) =>
    mergeProps(
      {
        ref: panelRef,
        id: ids.panel,
        role: "region" as const,
        tabIndex: -1,
        "aria-label": items.length ? `${labels.panel}, ${items.length}` : labels.panel,
        "aria-describedby": items.length ? ids.hint : undefined,
        "data-nc": "",
        "data-nc-part": "panel",
        "data-state": state,
        "data-empty": items.length ? undefined : "",
        "data-placed": placed ? "" : undefined,
        "data-entered": entered ? "" : undefined,
        // Composite-widget entry: focus lands on the panel when it opens; the first arrow moves into the list.
        onKeyDown: (e: React.KeyboardEvent) => {
          if (e.target !== e.currentTarget) return; // a card has focus: its own handler owns the key
          if (e.key === "ArrowDown" || e.key === "Home") {
            e.preventDefault();
            roving.focusAt(0);
          } else if (e.key === "ArrowUp" || e.key === "End") {
            e.preventDefault();
            roving.focusAt(-1);
          }
        },
      },
      props,
    );

  const getListProps = (props?: Props) =>
    mergeProps({ "data-nc-part": "list", style: { "--nc-count": items.length } as React.CSSProperties }, props);

  const getDismissAllProps = (props?: Props) =>
    mergeProps({ type: "button" as const, "data-nc-part": "dismiss-all", onClick: dismissal.dismissAll }, props);

  return {
    open,
    setOpen,
    items,
    unread,
    store,
    getTriggerProps,
    getBadgeProps,
    getPanelProps,
    getListProps,
    getDismissAllProps,
    /** Not part of the public API: what the parts and cards need. */
    internal: {
      labels,
      expandMode,
      swipeDirection,
      mounted,
      seen,
      // Namespaced, not spread: two hooks returning the same key could otherwise silently shadow each other.
      expansion,
      roving,
      dismissal,
      announcement,
      ids,
      triggerRef,
      panelRef,
      interactedOutside,
      onEscapeKeyDown,
      sonar,
      setSonar,
      setPlaced,
    },
  };
}

export type CenterState = ReturnType<typeof useNotificationCenter>;
