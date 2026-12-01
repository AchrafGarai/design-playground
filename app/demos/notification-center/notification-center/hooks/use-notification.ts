// ONE CARD'S BRAIN (layer 1)
// Given an id, a card finds its own data in the center's list and gets a dismiss function for itself.
// Later layers add expand/collapse, keyboard and labels here, so the card component stays display-only.

import { useCenter } from "../context";
import type { Notification } from "../store";

export type NotificationState = {
  /** undefined when the notification is gone (just dismissed). */
  data: Notification | undefined;
  dismiss: () => void;
  toggle: () => void;
  expanded: boolean;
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

  return { data, dismiss, toggle, expanded };
}
