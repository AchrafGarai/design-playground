// BODY 1: THE BAR (pass 2). A <button> with a fill behind its label, and a check for success. All behaviour comes
// from the hook; this file only decides what each state looks like (a ring body, later, reuses the hook untouched).
import type * as React from "react";
import "./hold-to-confirm.css";
import type { HoldOptions } from "./types";
import { useHoldToConfirm } from "./use-hold-to-confirm";

type HoldToConfirmProps = HoldOptions & {
  /** The label, e.g. "Hold to delete". */
  children: React.ReactNode;
};

export function HoldToConfirm({ children, ...options }: HoldToConfirmProps) {
  const { buttonProps } = useHoldToConfirm(options);

  return (
    <button type="button" data-hold="" {...buttonProps}>
      {/* The fill: a layer behind the text, scaled from 0 to full width. Scaling (not changing width) means the
          label never moves or reflows, and the browser can animate it without layout work. */}
      <span data-hold-part="fill" aria-hidden="true" />
      {/* Label and check share one grid cell: the check swaps in on success without the button changing size. */}
      <span data-hold-part="content">
        <span data-hold-part="label">{children}</span>
        <svg data-hold-part="check" viewBox="0 0 16 16" aria-hidden="true">
          <path d="M3.5 8.5l3 3 6-7" />
        </svg>
      </span>
    </button>
  );
}
