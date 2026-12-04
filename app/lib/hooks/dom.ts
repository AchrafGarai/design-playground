// Small DOM helpers shared by the hooks. No React here.
import type * as React from "react";

/** Plain text of a ReactNode when it is a string or number (for labels like "Dismiss: <title>"). */
export const text = (node: React.ReactNode) =>
  typeof node === "string" || typeof node === "number" ? String(node) : "";

/** Keys typed into a field inside a card must never dismiss it or move focus. */
export const isEditable = (el: EventTarget | null) =>
  el instanceof HTMLElement && (el.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName));

/** Reads a duration token ("220ms" or "0.22s") from an element's computed style, in ms; `fallback` when unset. */
export const readMs = (el: Element, name: string, fallback = 0) => {
  const v = getComputedStyle(el).getPropertyValue(name).trim();
  const n = Number.parseFloat(v);
  return Number.isNaN(n) ? fallback : v.endsWith("ms") ? n : n * 1000;
};

/** Reads a unitless number token (e.g. --nc-exit-overlap) from an element. */
export const readNumber = (el: Element, name: string, fallback: number) => {
  const n = Number.parseFloat(getComputedStyle(el).getPropertyValue(name));
  return Number.isNaN(n) ? fallback : n;
};

/** Reads a px length token (e.g. --nc-collision-padding). */
export const readPx = (el: Element | null, name: string) =>
  el ? Number.parseFloat(getComputedStyle(el).getPropertyValue(name)) || 0 : 0;

/** Resolves when every running animation/transition on the element (and below) has finished or been cancelled.
 *  Waits one frame first, so transitions started in this frame are counted. */
export const settled = (el: Element) =>
  new Promise<void>((resolve) =>
    requestAnimationFrame(() => {
      Promise.allSettled(el.getAnimations({ subtree: true }).map((a) => a.finished)).then(() => resolve());
    }),
  );
