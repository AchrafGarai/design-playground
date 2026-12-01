// ONE CARD'S BRAIN (layer 1)
// Given an id, a card finds its own data in the center's list and gets a dismiss function for itself.
// Later layers add expand/collapse, keyboard and labels here, so the card component stays display-only.

import type { Notification } from "../store";

export type NotificationState = {
  /** undefined when the notification is gone (just dismissed). */
  data: Notification | undefined;
  dismiss: () => void;
};

export function useNotification(id: string): NotificationState {
  // TODO: read the center (useCenter from ../context) and find this id in its items.
  // TODO: dismiss() that dismisses this id.
  void id;
  return { data: undefined, dismiss: () => {} };
}
