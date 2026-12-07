// BODY 1: THE BAR. A <button> with a fill behind its label, and an optional icon before it: delete, archive, send,
// publish. Sized to sit next to other buttons (`size`). All behaviour comes from the hook; this file only decides the
// markup, and hold-to-confirm.css what each state looks like.
import type * as React from "react";
import "./hold-to-confirm.css";
import { type HoldBodyProps, HoldCheck, HoldLabelStack, HoldStatus, useHoldBody } from "./body";

export type HoldToConfirmProps = HoldBodyProps & {
  /** An icon before the label (an <svg>), the same one a HoldRing would show alone. Decorative. */
  icon?: React.ReactNode;
};

export function HoldToConfirm({ icon, ...props }: HoldToConfirmProps) {
  const { state, text, look, buttonProps } = useHoldBody(props);

  return (
    <>
      <button data-hold="bar" {...look} {...buttonProps}>
        {/* The fill: a layer behind the text, scaled from 0 to full width. Scaling (not changing width) means the
            label never moves or reflows, and the browser animates it without layout work. */}
        <span data-hold-part="fill" aria-hidden="true" />
        {/* The face (icon + label) and the check share one cell: the check swaps in without a size change. */}
        <span data-hold-part="content">
          <span data-hold-part="face">
            {icon ? (
              <span data-hold-part="icon" aria-hidden="true">
                {icon}
              </span>
            ) : null}
            <HoldLabelStack text={text} />
          </span>
          <HoldCheck />
        </span>
      </button>
      <HoldStatus state={state} text={text} />
    </>
  );
}
