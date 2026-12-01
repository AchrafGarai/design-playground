// React contexts: the center's state for every part, and one card's state for the parts inside it.
import * as React from "react";
import type { ItemState } from "./hooks/use-notification";
import type { CenterState } from "./hooks/use-notification-center";

export const CenterContext = React.createContext<CenterState | null>(null);
export const ItemContext = React.createContext<ItemState | null>(null);

export function useCenter() {
  const ctx = React.useContext(CenterContext);
  if (!ctx) throw new Error("Notification parts must be inside <NotificationCenter>.");
  return ctx;
}

export function useItem() {
  const ctx = React.useContext(ItemContext);
  if (!ctx) throw new Error("This part must be inside <Notification>.");
  return ctx;
}
