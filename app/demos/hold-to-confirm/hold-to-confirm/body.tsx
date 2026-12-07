// What both bodies share: the bar (hold-to-confirm.tsx) and the ring (hold-ring.tsx) are two looks on one hook.
// This file holds what isn't a look: splitting props, the words, the check, and what a screen reader hears.
// A third body would only need markup and CSS.
import type * as React from "react";
import { type HoldLabels, holdLabels } from "./labels";
import type { HoldOptions, HoldState } from "./types";
import { useHoldToConfirm } from "./use-hold-to-confirm";

export type HoldSize = "sm" | "md" | "lg" | "xl";

/** Props every body takes: the hook's options, the words, the look, and any other <button> attribute. */
export type HoldBodyProps = HoldOptions &
  Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, "children" | "onError" | "disabled"> & {
    /** The words. Default holdLabels() ("Hold to confirm"…); pass holdLabels("delete", "Deleted"), or your own. */
    labels?: Partial<HoldLabels>;
    /** The <button>, for focus management (a roving list, focus after removal). Merged with ours. */
    ref?: React.Ref<HTMLButtonElement>;
    /** Height, to sit next to other buttons: sm 32px (the playground's .btn), md 36px (shadcn's default, the
     *  default here), lg 40px. The ring also takes xl (56px). */
    size?: HoldSize;
    /** "shadcn" (default): your project's shadcn/ui variables (--primary, --foreground, --input…), so it follows
     *  your theme. "portfolio": the playground's own tokens and blue (what the playground's demos use). */
    theme?: "shadcn" | "portfolio";
    /** "outline" (default): a hairline, no fill. "secondary": a soft filled surface, no hairline. "primary": the
     *  call to action, filled with the page's accent (it takes no tone: the hold deepens the accent itself). */
    variant?: "outline" | "secondary" | "primary";
    /** "danger" (default): the hold tints red. "neutral": the text colour, for weighty acts that aren't destructive
     *  (deploy, send). "accent": neutral, but the progress (the part that fills) is the call-to-action
     *  blue, to echo a primary button on quieter ones. An error is red either way. */
    tone?: "danger" | "neutral" | "accent";
  };

/** Runs the hook and splits a body's props: the look (data attributes for the CSS), the hook's options, and the
 *  button's own attributes (className, aria-describedby, your onClick…), merged by the prop getter. */
export function useHoldBody({
  labels,
  size = "md",
  theme = "shadcn",
  variant = "outline",
  tone = "danger",
  ...props
}: HoldBodyProps) {
  const { onConfirm, onCancel, onError, duration, cancelDistance, resultDuration, armDuration, disabled, ...attrs } =
    props;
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
    look: { "data-size": size, "data-hold-theme": theme, "data-variant": variant, "data-tone": tone },
    buttonProps: hold.getButtonProps(attrs),
  };
}

/** The labels a button can show. CSS picks one from data-state and data-input. */
const VISIBLE_LABELS = ["hold", "press", "armed", "working", "failed"] as const;

/**
 * Every visible label, stacked in one grid cell, so the button is as wide as the widest and never resizes when the
 * words change. The hidden ones are `visibility: hidden`, out of the accessibility tree: the button's name is
 * always the label you see.
 */
export function HoldLabelStack({ text }: { text: HoldLabels }) {
  return (
    <span data-hold-part="labels">
      {VISIBLE_LABELS.map((key) => (
        <span key={key} data-hold-label={key}>
          {text[key]}
        </span>
      ))}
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

/** What each state says out loud. Holding says nothing: a percentage read every few hundred ms drowns the page. */
const ANNOUNCED: Partial<Record<HoldState, keyof HoldLabels>> = {
  armed: "armed",
  confirming: "working",
  success: "done",
  error: "failed",
};

/**
 * A polite live region *next to* the button (anything inside a button is part of its name). Always in the page,
 * since a region added at the moment it speaks is often missed, and empty between messages, so the same message
 * twice in a row is announced twice.
 */
export function HoldStatus({ state, text }: { state: HoldState; text: HoldLabels }) {
  const key = ANNOUNCED[state];
  return (
    <span data-hold-part="status" role="status">
      {key ? text[key] : ""}
    </span>
  );
}
