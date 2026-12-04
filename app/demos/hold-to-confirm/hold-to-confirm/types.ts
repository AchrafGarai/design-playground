// THE API, AS TYPES (pass 2). Written before the code, so the shape is agreed first.
import type * as React from "react";

/**
 * Where the button is in its life (spec §3). One value instead of booleans (isHolding, isConfirming…): six states
 * can't combine into an illegal one, eight flags can.
 *
 *           press                              time's up
 *   idle ─────────────► holding ─────────────────────────► confirming ──► onConfirm() ──┬─► success ──► idle
 *    ▲                     │ release early / drifted 40px away                          └─► error ────► idle
 *    └──── cancelling ◄────┘ (the bar slides back)
 */
export type HoldState = "idle" | "holding" | "cancelling" | "confirming" | "success" | "error";

/** What you give the hook. Durations are ms; JS owns them and hands them to CSS (see `buttonProps.style`). */
export type HoldOptions = {
  /** Runs once the hold has lasted `duration`. Return a promise and the button waits for it (`confirming`). */
  onConfirm: () => void | Promise<void>;
  /** A hold that ended early. */
  onCancel?: () => void;
  /** onConfirm threw or rejected. The button shows `error` either way; this is where you hear why. */
  onError?: (error: unknown) => void;
  /** How long to hold. Default 1500. */
  duration?: number;
  /** How far (px) the pointer may drift outside the button before the hold cancels (fork 1). Default 40. */
  cancelDistance?: number;
  /** How long `success` (and `error`) show before going back to idle (fork 6). Default 800. */
  resultDuration?: number;
};

/** What the hook gives back. */
export type HoldApi = {
  state: HoldState;
  /** Where the fill is heading: 0 or 1, never 0.47. The live value is in CSS, so React never renders per frame. */
  progress: 0 | 1;
  /** Ends a hold from outside (a route change, a modal opening). Does nothing unless holding. */
  cancel: () => void;
  /** Spread on the <button>: the state for CSS, the timings for CSS, and the pointer handlers. */
  buttonProps: {
    "data-state": HoldState;
    style: React.CSSProperties;
    onPointerDown: (e: React.PointerEvent<HTMLElement>) => void;
    onPointerMove: (e: React.PointerEvent<HTMLElement>) => void;
    onPointerUp: (e: React.PointerEvent<HTMLElement>) => void;
    onPointerCancel: (e: React.PointerEvent<HTMLElement>) => void;
  };
};
