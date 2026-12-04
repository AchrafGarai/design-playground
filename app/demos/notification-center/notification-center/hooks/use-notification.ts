// ONE CARD'S BRAIN (layer 1)
// Given an id, a card finds its own data in the center's list and gets a dismiss function for itself.
// Later layers add expand/collapse, keyboard and labels here, so the card component stays display-only.
// Like the center, it composes reusable hooks: swipe, exit, line clamp, presence (for the expanded part).

import { type CSSProperties, type KeyboardEvent, useId, useRef, useState } from "react";
import { composeRefs } from "~/lib/hooks/merge-props";
import { useLineClamp } from "~/lib/hooks/use-line-clamp";
import { usePresence } from "~/lib/hooks/use-presence";
import { useSwipe } from "~/lib/hooks/use-swipe";
import { useCenter } from "../context";
import type { Notification, NotificationAction } from "../store";
import { useExit } from "./use-exit";

/** Which way a card swipes out. "none" turns swiping off (the X and Delete still dismiss). */
const SWIPE = "right" as const;
/** The spring back after a short swipe uses the move role's spring, like every card movement (tokens.css). */
const SWIPE_TOKENS = {
  duration: "--nc-move-duration",
  easing: "--nc-move-easing",
  fadeDuration: "--nc-fade-duration",
  fadeEasing: "--nc-fade-easing",
};
/** The clamped lines, and where their full height goes for the expand spring (styles.css). */
const CLAMP = { selector: "[data-nc-part='title'], [data-nc-part='description']", fullHeight: "--nc-full" };

export type NotificationState = {
  /** undefined when the notification is gone (just dismissed). */
  data: Notification | undefined;
  dismiss: () => void;
  toggle: () => void;
  expanded: boolean;
  /** The expanded part stays mounted while it animates closed. */
  expandedMounted: boolean;
  expandedRef: (el: HTMLElement | null) => void;
  /** Spread on the <li>: refs, roving focus, swipe, and the card's state as data-* attributes. */
  itemProps: Record<string, unknown>;
  onKeyDown: (e: KeyboardEvent<HTMLElement>) => void;
  labels: { dismiss: string; expand: string; actions: string };
  /** On the element holding the title and the description, so their clamps can be measured. */
  setContentEl: (el: HTMLElement | null) => void;
  /** Something is hidden (cut-off text, details or actions), so the card can expand (and shows its chevron). */
  canExpand: boolean;
  unread: boolean;
  ids: { title: string; description: string; time: string };
  select: (action: NotificationAction) => void;
};

export function useNotification(id: string): NotificationState {
  const center = useCenter();
  const data = center.items.find((item) => item.id === id);
  const index = center.items.findIndex((item) => item.id === id);
  const cardRef = useRef<HTMLElement>(null);
  const dismissInfo = center.dismissing.get(id);
  const [contentEl, setContentEl] = useState<HTMLElement | null>(null);
  const base = useId();
  const ids = { title: `${base}-title`, description: `${base}-description`, time: `${base}-time` };

  // The X dismisses "via button", Delete/Backspace "via key": useExit reads it to pick how the card leaves.
  const dismiss = () => center.dismiss(id, { via: "button" });
  const swipe = useSwipe({
    card: cardRef,
    direction: SWIPE,
    disabled: !!dismissInfo,
    // A swipe tells the exit it was a swipe and how fast, so the card keeps going from where it was let go.
    onDismiss: (velocity) => center.dismiss(id, { via: "swipe", velocity }),
    // The title is a button but covers most of the card, so it may start a swipe (its release is never a click).
    ignore: "button:not([data-nc-part='summary']), a, input, textarea, select, [contenteditable='true']",
    tokens: SWIPE_TOKENS,
  });
  const toggle = () => {
    if (canExpand) center.toggleExpanded(id);
  };
  const expanded = center.expandedId === id;

  // The expanded part (details + actions) animates open and closed; usePresence keeps it until it has closed.
  const expandedNode = useRef<HTMLElement | null>(null);
  const expandedMounted = usePresence(expanded, expandedNode);
  const expandedRef = (el: HTMLElement | null) => {
    expandedNode.current = el;
  };

  // Measured only while collapsed: expanding removes the clamp.
  const truncated = useLineClamp(contentEl, !expanded, CLAMP);
  const hasMore = !!data?.details || !!data?.actions?.length;
  const canExpand = truncated || hasMore;
  const unread = center.isUnread(id);

  // An action runs its handler, then dismisses the card if it asked to.
  const select = async (action: NotificationAction) => {
    await action.onSelect?.(id);
    if (action.dismissOnSelect) center.dismiss(id, { via: "action" });
  };

  // The <li> needs both refs: roving focus finds it by id, and useExit animates it.
  const rovingProps = center.roving.getItemProps(id);
  const itemProps = {
    ...rovingProps,
    ref: composeRefs(cardRef, rovingProps.ref),
    ...swipe.handlers,
    "aria-labelledby": ids.title,
    "aria-describedby":
      [data?.description && ids.description, data?.time && ids.time].filter(Boolean).join(" ") || undefined,
    "data-state": expanded ? "expanded" : "collapsed",
    "data-unread": unread ? "" : undefined,
    "data-expandable": canExpand ? "" : undefined,
    "data-swipe-direction": SWIPE,
    // Its place in the list: the opening cascade staggers by it.
    style: { "--nc-index": index } as CSSProperties,
  };

  useExit({
    card: cardRef,
    info: dismissInfo,
    direction: SWIPE,
    offset: swipe.offset,
    onDone: () => center.finishDismiss(id),
  });

  const onKeyDown = (e: KeyboardEvent<HTMLElement>) => {
    if (e.target !== e.currentTarget) return;
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      toggle();
    }
    if (e.key === "Delete" || e.key === "Backspace") {
      e.preventDefault();
      center.dismiss(id, { via: "key" });
    }
  };

  const title = data?.title ?? "";
  const labels = {
    dismiss: `${center.labels.dismiss}: ${title}`,
    expand: `${center.labels.expand}: ${title}`,
    actions: center.labels.actions(title),
  };

  return {
    data,
    dismiss,
    toggle,
    expanded,
    expandedMounted,
    expandedRef,
    itemProps,
    onKeyDown,
    labels,
    setContentEl,
    canExpand,
    unread,
    ids,
    select,
  };
}
