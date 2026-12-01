// THE NOTICEBOARD (layer 1)
// <NotificationCenter> runs useNotificationCenter once and shares the result through a React context, so every
// part inside (bell, panel, list, card) can read it with useCenter() instead of receiving props at every level.

import { type CenterState, PLACEHOLDER_CENTER } from "./hooks/use-notification-center";

// TODO: create the context that holds a CenterState (React's createContext), and export it for center.tsx.

/** Read the center's state from anywhere inside <NotificationCenter>. */
export function useCenter(): CenterState {
  // TODO: read the context; throw a clear error if it's used outside <NotificationCenter>.
  return PLACEHOLDER_CENTER;
}
