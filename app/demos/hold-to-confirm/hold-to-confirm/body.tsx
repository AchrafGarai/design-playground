// WHAT BOTH BODIES SHARE: the bar (hold-to-confirm.tsx) and the ring (hold-ring.tsx) are two looks on one hook.
// This file holds the parts that aren't a look: splitting props, the words, the check, and what a screen reader
// hears. Adding a third body means writing markup and CSS only.
import type * as React from "react";
import { type HoldLabels, holdLabels } from "./labels";
import type { HoldOptions, HoldState } from "./types";
import { useHoldToConfirm } from "./use-hold-to-confirm";

/** Props every body takes: the hook's options, the words, and any other <button> attribute. */
export type HoldBodyProps = HoldOptions &
  Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, "children" | "onError" | "disabled"> & {
    /** The words. Default: holdLabels() ("Hold to confirm"…); pass holdLabels("delete", "Deleted"), or your own. */
    labels?: Partial<HoldLabels>;
    /** The <button>, for focus management (a roving list, focus after removal). Merged with ours, never replaced. */
    ref?: React.Ref<HTMLButtonElement>;
    /** Height and type, to sit next to other buttons: sm 32px (the playground's .btn, shadcn's sm), md 36px
     *  (shadcn's default), lg 40px. Default md. The ring also takes xl (56px). */
    size?: HoldSize;
    /** "portfolio" (default): the playground's variables. "shadcn": a shadcn/ui project's (--foreground, --input,
     *  --accent, --secondary, --destructive), so it matches that project's buttons, light and dark. */
    theme?: "portfolio" | "shadcn";
    /** "outline" (default): a hairline, no fill. "secondary": a soft filled surface, no hairline, for a row of
     *  quiet buttons. */
    variant?: "outline" | "secondary";
    /** "danger" (default): the hold tints red, for an act you can't take back (delete, revoke). "neutral": it
     *  tints in the text colour, for a weighty act that isn't destructive (deploy, send, publish). An error is
     *  red either way. */
    tone?: "danger" | "neutral";
  };

export type HoldSize = "sm" | "md" | "lg" | "xl";

/** Splits a body's props into the hook's options and the button's own attributes, and runs the hook. */
export function useHoldBody({
  labels,
  size = "md",
  theme = "portfolio",
  variant = "outline",
  tone = "danger",
  onConfirm,
  onCancel,
  onError,
  duration,
  cancelDistance,
  resultDuration,
  armDuration,
  disabled,
  ...rest // className, aria-describedby, your own onClick…: merged by the prop getter, never dropped
}: HoldBodyProps) {
  const hold = useHoldToConfirm({
    onConfirm,
    onCancel,
    onError,
    duration,
    cancelDistance,
    resultDuration,
    armDuration,
    disabled,
  });
  return {
    ...hold,
    text: { ...holdLabels(), ...labels },
    // Size, theme, variant and tone are data attributes: the CSS reads them, like data-state.
    look: { "data-size": size, "data-hold-theme": theme, "data-variant": variant, "data-tone": tone },
    buttonProps: hold.getButtonProps(rest),
  };
}

/**
 * Every visible label, stacked in one grid cell; CSS shows the one that fits `data-state` and `data-input`. The cell
 * is as wide as the widest, so the button never changes size when the words change. A hidden label
 * (visibility: hidden) is out of the accessibility tree too, so the button's name is always the visible one.
 */
export function HoldLabelStack({ text }: { text: HoldLabels }) {
  return (
    <span data-hold-part="labels">
      <span data-hold-label="hold">{text.hold}</span>
      <span data-hold-label="press">{text.press}</span>
      <span data-hold-label="armed">{text.armed}</span>
      <span data-hold-label="failed">{text.failed}</span>
    </span>
  );
}

/** The success check. pathLength="1" lets CSS draw it in with a dash of length 1, whatever its real size. */
export function HoldCheck() {
  return (
    <svg data-hold-part="check" viewBox="0 0 16 16" aria-hidden="true">
      <path d="M3.5 8.5l3 3 6-7" pathLength="1" />
    </svg>
  );
}

const MESSAGE: Partial<Record<HoldState, keyof HoldLabels>> = { armed: "armed", success: "done", error: "failed" };

/**
 * What a screen reader hears (fork 5, C): nothing while the fill runs (a percentage read out every few hundred ms
 * would drown the page), then the moments that matter: armed ("Press again to delete"), done ("Deleted"), failed
 * ("Couldn't delete").
 *
 * A polite live region rendered *next to* the button, never inside it: anything inside a button is part of its name.
 * It is always in the page (a region added at the moment it speaks is often missed), and it goes back to empty
 * between messages, so arming twice in a row is announced twice.
 */
export function HoldStatus({ state, text }: { state: HoldState; text: HoldLabels }) {
  const key = MESSAGE[state];
  return (
    <span data-hold-part="status" role="status">
      {key ? text[key] : ""}
    </span>
  );
}
