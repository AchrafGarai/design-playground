// BODY 2: THE RING. A round, icon-only button with a ring that fills around the icon, as tall as a bar of the same
// `size` (an icon button beside a text button), or xl (56px) for a lock screen or a hero: "hold to sign",
// a compact delete in a toolbar or a list row. The same hook as the bar, untouched: if the ring needed a change in
// the hook, the hook would have known too much about the bar.
//
// Icon only, but never nameless: the labels are still inside the button, visually hidden, so the button's name is
// "Hold to delete" (or "Press twice to delete" from a keyboard). When the words matter to someone *looking* (armed:
// "Press again", failed) the caption appears under the ring, then hides again. `showLabel` keeps it on.
import type * as React from "react";
import "./hold-to-confirm.css";
import { type HoldBodyProps, HoldCheck, HoldLabelStack, HoldStatus, useHoldBody } from "./body";

export type HoldRingProps = HoldBodyProps & {
  /** The icon (an <svg>, 20–24px). Decorative: the name comes from the labels. */
  children: React.ReactNode;
  /** Keep the caption visible under the ring, not only while armed or failed. Default false. */
  showLabel?: boolean;
  /** Where the caption appears: centred under the ring (default), or as a small bubble before it ("start"), for a
   *  ring at the end of a list row, where a caption below would cover the next row. */
  captionPlacement?: "below" | "start";
};

export function HoldRing({ children, showLabel = false, captionPlacement = "below", ...props }: HoldRingProps) {
  const { state, text, look, buttonProps } = useHoldBody(props);

  return (
    <>
      <button
        data-hold="ring"
        data-show-label={showLabel || undefined}
        data-caption={captionPlacement}
        {...look}
        {...buttonProps}
      >
        {/* The ring: a track and an arc, both circles with pathLength="1", so the arc's dash is 1 long whatever the
            radius, and CSS fills it by moving stroke-dashoffset from 1 (empty) to 0 (full). Rotated to start at 12. */}
        <svg data-hold-part="ring" viewBox="0 0 48 48" aria-hidden="true">
          <circle data-hold-part="track" cx="24" cy="24" r="22" pathLength="1" />
          <circle data-hold-part="arc" cx="24" cy="24" r="22" pathLength="1" />
        </svg>
        <span data-hold-part="content">
          <span data-hold-part="icon" aria-hidden="true">
            {children}
          </span>
          <HoldCheck />
        </span>
        <span data-hold-part="caption">
          <HoldLabelStack text={text} />
        </span>
      </button>
      <HoldStatus state={state} text={text} />
    </>
  );
}
