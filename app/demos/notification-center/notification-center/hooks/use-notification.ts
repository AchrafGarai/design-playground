// ONE CARD'S BRAIN (layer 1)
// Given an id, a card finds its own data in the center's list and gets a dismiss function for itself.
// Later layers add expand/collapse, keyboard and labels here, so the card component stays display-only.

import type { KeyboardEvent } from "react";
import { useCenter } from "../context";
import type { Notification } from "../store";
import type { CenterState } from "./use-notification-center";

export type NotificationState = {
  /** undefined when the notification is gone (just dismissed). */
  data: Notification | undefined;
  dismiss: () => void;
  toggle: () => void;
  expanded: boolean;
  itemProps: ReturnType<CenterState["roving"]["getItemProps"]>;
  onKeyDown: (e: KeyboardEvent<HTMLElement>) => void;
  labels: { dismiss: string; expand: string };
};

export function useNotification(id: string): NotificationState {
  const center = useCenter();
  const data = center.items.find((item) => item.id === id);
  const dismiss = () => center.dismiss(id);
  const toggle = () => {
    if (canExpand) center.toggleExpanded(id);
  };
  const expanded = center.expandedId === id;
  const canExpand = data?.description !== undefined;

  const itemProps = { ...center.roving.getItemProps(id) };

  const onKeyDown = (e: KeyboardEvent<HTMLElement>) => {
    if (e.target !== e.currentTarget) return;
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      toggle();
    }
    if (e.key === "Delete" || e.key === "Backspace") {
      e.preventDefault();
      dismiss();
    }
  };

  const title = data?.title ?? "";
  const labels = {
    dismiss: `Dismiss: ${title}`,
    expand: `Show more: ${title}`,
  };

  return { data, dismiss, toggle, expanded, itemProps, onKeyDown, labels };
}
