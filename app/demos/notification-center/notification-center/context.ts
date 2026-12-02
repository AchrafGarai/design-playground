// THE NOTICEBOARD (layer 1)
// <NotificationCenter> runs useNotificationCenter once and shares the result through a React context, so every
// part inside (bell, panel, list, card) can read it with useCenter() instead of receiving props at every level.

import { createContext, useContext } from "react";
import type { CenterState } from "./hooks/use-notification-center";

// TODO: create the context that holds a CenterState (React's createContext), and export it for center.tsx.

export const CenterContext = createContext<CenterState | null>(null);

/** Read the center's state from anywhere inside <NotificationCenter>. */
export function useCenter(): CenterState {
  const center = useContext(CenterContext);
  if (center === null) {
    throw new Error("useCenter must be used inside NotificationCenter");
  }
  return center;
}
