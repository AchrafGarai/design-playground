// 2 · THE CONTEXT (the shared noticeboard)
// Many small components need the same information: the bell needs the count, each card needs to know whether it's
// expanded, the Clear all button needs dismissAll(). Passing all of that down as props through every level gets
// messy ("prop drilling"). React context is a noticeboard: one component pins the state up, any component inside
// can read it.

import { createContext, useContext } from "react";
import type { CenterState } from "./3-use-center";
import type { ItemState } from "./4-use-notification";

// ─── BLOCK 1: Two noticeboards ───
// One for the whole center (the panel's brain), one per card (that card's brain). A card's parts (title, dismiss
// button…) read the card board; everything reads the center board. They start as null: "nobody pinned anything".

export const CenterContext = createContext<CenterState | null>(null);
export const ItemContext = createContext<ItemState | null>(null);

// ─── BLOCK 2: Reading the boards safely ───
// useContext returns null if a component is used outside its provider (say, a card part outside a card). Instead of
// failing later with a confusing "cannot read property of null", these helpers fail right away with a clear message.

export function useCenter() {
  const center = useContext(CenterContext);
  if (center === null) {
    throw new Error("This part must be inside <LearnCenter>.");
  }
  return center;
}

export function useItem() {
  const card = useContext(ItemContext);
  if (card === null) {
    throw new Error("This part must be inside <LearnCard>.");
  }
  return card;
}

// ─── How this connects ───
// 5-components.tsx pins the boards: <LearnCenter> puts the result of useNotificationCenter() (3-use-center.ts) on
// CenterContext, and each <LearnCard> puts the result of useNotification() (4-use-notification.ts) on ItemContext.
// 4-use-notification.ts and the parts in 5-components.tsx read them with useCenter() and useItem().
