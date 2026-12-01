// Roving focus between cards (decisions §12, §21): the list is one Tab stop; arrows move between cards and wrap.
import * as React from "react";
import type { NotificationId } from "../api";
import type { StoredNotification } from "../store";

export function useRovingFocus(
  items: readonly StoredNotification[],
  itemsRef: React.RefObject<readonly StoredNotification[]>,
) {
  /** Each card's focusable summary, registered by the card. */
  const summaries = React.useRef(new Map<NotificationId, HTMLElement>());
  const [activeIdState, setActiveId] = React.useState<NotificationId | null>(null);

  // If the active card disappears without focus (programmatic dismiss), the stop goes to its neighbour, not the top.
  const lastIndex = React.useRef(0);
  let index = items.findIndex((n) => n.id === activeIdState);
  if (index === -1) index = Math.min(lastIndex.current, items.length - 1);
  lastIndex.current = Math.max(0, index);
  const activeId = items[index]?.id ?? null;

  const focusItem = React.useCallback((id: NotificationId) => {
    setActiveId(id);
    const el = summaries.current.get(id);
    el?.focus({ preventScroll: true });
    // "nearest": only scroll if the card is out of view; never re-centre the stack on every keypress. Smooth or not is
    // the panel's scroll-behavior (styles.css), so reduced motion is handled there.
    el?.scrollIntoView({ block: "nearest" });
  }, []);

  /** Focus by position; out-of-range indexes wrap (−1 is the last card). */
  const focusAt = React.useCallback(
    (i: number) => {
      const list = itemsRef.current ?? [];
      const target = list.length ? list[((i % list.length) + list.length) % list.length] : undefined;
      if (target) focusItem(target.id);
    },
    [itemsRef, focusItem],
  );

  return { summaries, activeId, setActiveId, focusItem, focusAt };
}
