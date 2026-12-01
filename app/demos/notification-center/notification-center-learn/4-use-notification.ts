// 4 · ONE CARD'S BRAIN (useNotification)
// Each card calls this hook with its own id. It finds the card's data, works out whether the card is expanded, and
// hands back "prop getters": small functions that return every prop a part of the card needs (ARIA labels, click
// handlers, ids). The components just spread them: <button {...getDismissProps()} />.

import type * as React from "react";
import { useCenter } from "./2-context";

export function useNotification(id: string) {
  const center = useCenter();

  // ─── BLOCK 1: Find my own data ───
  // The card only receives its id. It looks itself up in the center's list, so it always shows the latest data.
  // `position` is its place in the list (0 = top); the keyboard needs it in block 4.

  const position = center.items.findIndex((item) => item.id === id);
  const data = center.items[position];

  // ─── BLOCK 2: Expanded or not ───
  // The center remembers the one expanded id (3-use-center.ts, block 4). This card is expanded if that id is its own.
  // A card can only expand if it has details to show.

  const expanded = center.expandedId === id;
  const canExpand = data?.details !== undefined;

  function toggle() {
    if (canExpand) {
      center.toggleExpanded(id);
    }
  }

  // ─── BLOCK 3: Ids that connect the parts for screen readers ───
  // ARIA attributes point at other elements by id: "this card is named by the element with id X". Building the ids
  // from the card's own id keeps them unique on the page.

  const ids = {
    title: `${id}-title`,
    description: `${id}-description`,
    details: `${id}-details`,
  };
  const title = data?.title ?? "";

  // ─── BLOCK 4: Prop getters ───
  // Each function returns the props for one part. Keeping them here (not in the JSX) puts all the behaviour of a
  // card in one file, and lets the components stay simple.

  /** The <li> around the card. data-state lets CSS style an expanded card differently. */
  function getCardProps() {
    return {
      "data-learn": "card",
      "data-state": expanded ? "expanded" : "collapsed",
    };
  }

  /**
   * The card body: an "article" (a self-contained piece of content) named by its title.
   * Only the top card is in the Tab order (tabIndex 0); the others are reached with the arrow keys (tabIndex -1).
   * That way Tab jumps over the whole list in one press instead of stopping on every card.
   */
  function getSummaryProps() {
    return {
      role: "article",
      tabIndex: position === 0 ? 0 : -1,
      "aria-labelledby": ids.title,
      "aria-describedby": data?.description ? ids.description : undefined,
      "data-learn": "summary",
      onClick: toggle,
      onKeyDown: (event: React.KeyboardEvent) => {
        // Enter or Space on a focused card expands it, the same as a click.
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault(); // Space would otherwise scroll the panel
          toggle();
        }
      },
    };
  }

  /** The chevron button. aria-expanded tells screen readers whether the details are showing. */
  function getToggleProps() {
    return {
      type: "button" as const,
      "aria-expanded": expanded,
      "aria-controls": ids.details,
      "aria-label": `Show more: ${title}`,
      "data-learn": "toggle",
      onClick: toggle,
    };
  }

  /**
   * The details region. It is always rendered, so CSS can animate its height both ways (6-styles.css).
   * While collapsed it is `inert`: invisible to screen readers and impossible to Tab into, though still in the page.
   */
  function getDetailsProps() {
    return {
      id: ids.details,
      "data-learn": "details",
      "data-state": expanded ? "open" : "closed",
      inert: !expanded,
    };
  }

  /** The X button. Its label names the card, so "Dismiss" alone is never ambiguous. */
  function getDismissProps() {
    return {
      type: "button" as const,
      "aria-label": `Dismiss: ${title}`,
      "data-learn": "dismiss",
      onClick: () => center.dismiss(id),
    };
  }

  return {
    data,
    expanded,
    canExpand,
    ids,
    getCardProps,
    getSummaryProps,
    getToggleProps,
    getDetailsProps,
    getDismissProps,
  };
}

export type ItemState = ReturnType<typeof useNotification>;

// ─── How this connects ───
// <LearnCard id="…"> (5-components.tsx) calls useNotification(id) and pins the result on ItemContext
// (2-context.ts). The card's parts spread the prop getters. The hook itself reads the center from
// 3-use-center.ts through useCenter(): `items`, `expandedId`, `toggleExpanded` and `dismiss`.
