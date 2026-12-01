// Two-phase dismissal (decisions §22, §23). A dismissed card is first marked "dismissing" and plays its exit; only
// when the exit has finished does the card call `finishDismiss`, which removes it from the store.
import * as React from "react";
import type { NotificationId } from "../api";
import type { createNotificationStore, StoredNotification } from "../store";

/** Why a card is leaving: drives its exit (a swipe keeps its velocity, Clear all staggers by order). */
export interface DismissInfo {
  via: "swipe" | "button" | "key" | "action" | "all";
  /** Position in a Clear all, for the stagger. */
  order?: number;
  /** Release velocity, px/ms along the swipe direction (swipe only). */
  velocity?: number;
}

interface Deps {
  store: ReturnType<typeof createNotificationStore>;
  itemsRef: React.RefObject<readonly StoredNotification[]>;
  summaries: React.RefObject<Map<NotificationId, HTMLElement>>;
  panelRef: React.RefObject<HTMLElement | null>;
  setActiveId: (id: NotificationId) => void;
  focusItem: (id: NotificationId) => void;
  requestExpanded: (id: NotificationId, value: boolean) => void;
  onClearedAll: () => void;
}

export function useDismissal({
  store,
  itemsRef,
  summaries,
  panelRef,
  setActiveId,
  focusItem,
  requestExpanded,
  onClearedAll,
}: Deps) {
  const [dismissing, setDismissing] = React.useState<ReadonlyMap<NotificationId, DismissInfo>>(() => new Map());
  const ref = React.useRef(dismissing);
  ref.current = dismissing;
  const update = React.useCallback((fn: (next: Map<NotificationId, DismissInfo>) => void) => {
    const next = new Map(ref.current);
    fn(next);
    ref.current = next;
    setDismissing(next);
  }, []);

  /** Starts a card's exit. Focus moves at once to its neighbour (next, else previous, else the panel), and only if
   *  focus was in that card: never left on a card that's on its way out. */
  const dismiss = React.useCallback(
    (id: NotificationId, info: DismissInfo = { via: "button" }) => {
      if (ref.current.has(id)) return;
      const list = store.getSnapshot().filter((n) => n.id === id || !ref.current.has(n.id));
      const i = list.findIndex((n) => n.id === id);
      const neighbour = list[i + 1] ?? list[i - 1];
      const card = summaries.current?.get(id)?.closest("[data-nc-part='notification']");
      const hadFocus = !!card && card.contains(document.activeElement);
      update((next) => next.set(id, info));
      if (neighbour) setActiveId(neighbour.id);
      if (!hadFocus) return;
      if (neighbour) focusItem(neighbour.id);
      else panelRef.current?.focus();
    },
    [store, summaries, panelRef, setActiveId, focusItem, update],
  );

  /** Called by the card when its exit has finished: now it really leaves the store. */
  const finishDismiss = React.useCallback(
    (id: NotificationId) => {
      requestExpanded(id, false);
      store.dismiss(id);
      update((next) => next.delete(id));
    },
    [store, requestExpanded, update],
  );

  /** Clear all: every card exits, staggered in list order (--nc-stagger; 0 under reduced motion). */
  const dismissAll = React.useCallback(() => {
    const ids = (itemsRef.current ?? []).filter((n) => !ref.current.has(n.id)).map((n) => n.id);
    if (!ids.length) return;
    update((next) => {
      ids.forEach((id, order) => {
        next.set(id, { via: "all", order });
      });
    });
    onClearedAll();
    panelRef.current?.focus();
  }, [itemsRef, panelRef, update, onClearedAll]);

  return { dismissing, dismiss, finishDismiss, dismissAll };
}
