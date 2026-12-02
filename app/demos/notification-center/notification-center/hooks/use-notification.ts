// ONE CARD'S BRAIN (layer 1)
// Given an id, a card finds its own data in the center's list and gets a dismiss function for itself.
// Later layers add expand/collapse, keyboard and labels here, so the card component stays display-only.

import { type KeyboardEvent, useRef, useState } from "react";
import { useCenter } from "../context";
import { composeRefs } from "../lib/merge-props";
import type { Notification } from "../store";
import { useExit } from "./use-exit";
import { useLineClamp } from "./use-line-clamp";
import type { CenterState } from "./use-notification-center";
import { useSwipe } from "./use-swipe";

export type NotificationState = {
  /** undefined when the notification is gone (just dismissed). */
  data: Notification | undefined;
  dismiss: () => void;
  toggle: () => void;
  expanded: boolean;
  itemProps: ReturnType<CenterState["roving"]["getItemProps"]>;
  onKeyDown: (e: KeyboardEvent<HTMLElement>) => void;
  labels: { dismiss: string; expand: string };
  setDescriptionEl: (el: HTMLElement | null) => void;
  /** The description is cut off, so the card can expand (and shows its chevron). */
  canExpand: boolean;
};

export function useNotification(id: string): NotificationState {
  const center = useCenter();
  const data = center.items.find((item) => item.id === id);
  const cardRef = useRef<HTMLElement>(null);
  const dismissInfo = center.dismissing.get(id);
  const [descriptionEl, setDescriptionEl] = useState<HTMLElement | null>(null);

  // The X dismisses "via button", Delete/Backspace "via key": useExit reads it to pick how the card leaves.
  const dismiss = () => center.dismiss(id, { via: "button" });
  const swipe = useSwipe({
    card: cardRef,
    direction: "right",
    disabled: !!dismissInfo,
    // A swipe tells the exit it was a swipe and how fast, so the card keeps going from where it was let go.
    onDismiss: (velocity) => center.dismiss(id, { via: "swipe", velocity }),
  });
  const toggle = () => {
    if (canExpand) center.toggleExpanded(id);
  };
  const expanded = center.expandedId === id;
  // useLineClamp looks for the clamped parts *inside* the element it's given, so it gets the card (the
  // description's parent), not the description itself.
  const truncated = useLineClamp(descriptionEl?.parentElement ?? null, !expanded);
  const canExpand = truncated;

  // The <li> needs both refs: roving focus finds it by id, and useExit animates it.
  const rovingProps = center.roving.getItemProps(id);
  const itemProps = { ...rovingProps, ref: composeRefs(cardRef, rovingProps.ref), ...swipe.handlers };

  useExit({
    card: cardRef,
    info: dismissInfo,
    direction: "right",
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
    dismiss: `Dismiss: ${title}`,
    expand: `Show more: ${title}`,
  };

  return { data, dismiss, toggle, expanded, itemProps, onKeyDown, labels, setDescriptionEl, canExpand };
}
