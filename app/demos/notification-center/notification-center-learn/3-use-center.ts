// 3 · THE CENTER'S BRAIN (useNotificationCenter)
// A custom hook: a function whose name starts with "use" and that calls other hooks. This one holds every piece of
// state that belongs to the whole center: is the panel open, which notifications exist, which card is expanded.
// It has no JSX. The components in 5-components.tsx only display what this hook decides.

import type * as React from "react";
import { useId, useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";
import type { Store } from "./1-store";

// ─── BLOCK 1: Keep the panel on screen while it animates closed (usePresence) ───
// When the panel closes we want it to fade out, but React removes an element the moment we stop rendering it, so
// there would be nothing left to fade. This hook keeps the panel "mounted" (rendered) after `open` turns false,
// waits for the CSS fade to end (the browser's transitionend event), and only then lets it go.
// useLayoutEffect, not useEffect: it runs before the browser paints the closed state, so we are already listening
// when the fade starts. useEffect can run after a short fade has already finished, and we'd miss its end.

function usePresence(open: boolean, panelRef: React.RefObject<HTMLElement | null>) {
  const [mounted, setMounted] = useState(open);

  useLayoutEffect(() => {
    // Opening: render right away. The fade-in itself is pure CSS (see @starting-style in 6-styles.css).
    if (open) {
      setMounted(true);
      return;
    }

    const panel = panelRef.current;
    if (panel === null) {
      setMounted(false);
      return;
    }

    function onTransitionEnd(event: TransitionEvent) {
      // Children fire transitionend too (it "bubbles" up); only the panel's own opacity fade counts.
      if (event.target === panel && event.propertyName === "opacity") {
        setMounted(false);
      }
    }
    panel.addEventListener("transitionend", onTransitionEnd);

    // Safety net: if no transition runs (styles missing, say), don't leave an invisible panel behind forever.
    const safetyTimer = setTimeout(() => setMounted(false), 1000);

    // Cleanup runs if `open` flips back to true mid-fade: stop waiting, the panel stays.
    return () => {
      panel.removeEventListener("transitionend", onTransitionEnd);
      clearTimeout(safetyTimer);
    };
  }, [open, panelRef]);

  return mounted;
}

export function useNotificationCenter(store: Store) {
  // ─── BLOCK 2: The list of notifications ───
  // useSyncExternalStore connects React to a store that lives outside React (1-store.ts). It calls getSnapshot to
  // read the list and subscribe to hear about changes; whenever the store changes, this component re-renders.
  // The third argument is what the server sees (when the page is pre-rendered): an empty list.

  const items = useSyncExternalStore(store.subscribe, store.getSnapshot, () => EMPTY_LIST);

  // ─── BLOCK 3: Open or closed ───
  // Plain useState. Radix Popover (in 5-components.tsx) calls setOpen when the bell is clicked, Escape is pressed or
  // the user clicks outside. `mounted` (block 1) stays true a little longer than `open`, while the panel fades out.

  const [open, setOpen] = useState(false);
  const panelRef = useRef<HTMLElement>(null);
  const mounted = usePresence(open, panelRef);
  const panelId = useId();

  // ─── BLOCK 4: Which card is expanded (one at a time) ───
  // We store a single id, not a true/false per card. Storing one id is what makes "one at a time" automatic:
  // expanding a card replaces the id, so the previous card collapses without any extra code.

  const [expandedId, setExpandedId] = useState<string | null>(null);

  function toggleExpanded(id: string) {
    if (expandedId === id) {
      setExpandedId(null);
    } else {
      setExpandedId(id);
    }
  }

  // ─── BLOCK 5: Dismissing ───
  // Removing a card from the store removes it from the screen. The focused button disappears with it, and the
  // browser would drop focus to the top of the page, losing a keyboard user's place. So we move focus to the
  // panel. (The real version moves it to the next card instead.)

  function dismiss(id: string) {
    store.dismiss(id);
    panelRef.current?.focus();
  }

  function dismissAll() {
    store.dismissAll();
    panelRef.current?.focus();
  }

  // ─── BLOCK 6: Keyboard: arrow keys between cards ───
  // The panel listens for keys pressed anywhere inside it (key events "bubble" up from the focused card).
  // Down/Up find all the cards, see which one has focus, and focus the next/previous one, wrapping at the ends.
  // From the panel itself (nothing focused inside yet), Down goes to the first card and Up to the last.

  function onPanelKeyDown(event: React.KeyboardEvent) {
    if (event.key !== "ArrowDown" && event.key !== "ArrowUp") {
      return;
    }
    const panel = panelRef.current;
    if (panel === null) {
      return;
    }
    const cards = Array.from(panel.querySelectorAll<HTMLElement>("[data-learn='summary']"));
    if (cards.length === 0) {
      return;
    }
    event.preventDefault(); // otherwise the arrow would also scroll the panel

    const current = cards.indexOf(document.activeElement as HTMLElement); // -1 when no card has focus
    let next: number;
    if (event.key === "ArrowDown") {
      next = current + 1;
      if (next >= cards.length) next = 0; // past the last card: wrap to the first
    } else {
      next = current === -1 ? cards.length - 1 : current - 1;
      if (next < 0) next = cards.length - 1; // before the first card: wrap to the last
    }
    cards[next]?.focus();
    // "nearest" only scrolls if the card is out of view. Smooth or instant is decided in CSS (scroll-behavior).
    cards[next]?.scrollIntoView({ block: "nearest" });
  }

  // ─── BLOCK 7: Keyboard: Escape collapses before it closes ───
  // Radix closes the panel on Escape. If a card is expanded, we cancel that (preventDefault) and collapse the
  // card instead. A second Escape then closes the panel, and Radix puts focus back on the bell.

  function onEscapeKeyDown(event: KeyboardEvent) {
    if (expandedId !== null) {
      event.preventDefault();
      setExpandedId(null);
    }
  }

  // ─── BLOCK 8: Everything the components need, in one object ───
  return {
    items,
    open,
    setOpen,
    mounted,
    panelRef,
    panelId,
    expandedId,
    toggleExpanded,
    dismiss,
    dismissAll,
    onPanelKeyDown,
    onEscapeKeyDown,
  };
}

/** Defined once, outside the hook: React needs the server snapshot to be the same array every time. */
const EMPTY_LIST: never[] = [];

export type CenterState = ReturnType<typeof useNotificationCenter>;

// ─── How this connects ───
// <LearnCenter> (5-components.tsx) calls useNotificationCenter(store) with the store from 1-store.ts and pins the
// result on CenterContext (2-context.ts). Every part reads it from there: the bell reads `items.length` and `open`,
// the panel reads `mounted`, `panelRef` and the key handlers, and each card's hook (4-use-notification.ts) reads
// `items`, `expandedId`, `toggleExpanded` and `dismiss`.
