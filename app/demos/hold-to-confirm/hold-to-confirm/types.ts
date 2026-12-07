// THE API, AS TYPES. Written before the code, so the shape is agreed first.
import type * as React from "react";

/**
 * Where the button is in its life (spec §3). One value instead of booleans (isHolding, isArmed…): seven states
 * can't combine into an illegal one, a handful of flags can.
 *
 *   POINTER         press                              time's up
 *   idle ─────────────► holding ─────────────────────────► confirming ──► onConfirm() ──┬─► success ──► idle
 *    ▲                     │ release early / drifted 40px away   ▲                       └─► error ────► idle
 *    └──── cancelling ◄────┘ (the bar slides back)               │
 *                                                                │
 *   KEYBOARD   1st press           2nd press                     │
 *   idle ─────────────► armed ───────────────────────────────────┘
 *    ▲                    │ Esc / focus leaves / 3s go by
 *    └────────────────────┘
 */
export type HoldState = "idle" | "holding" | "armed" | "cancelling" | "confirming" | "success" | "error";

/** How the button was last reached: it decides the label ("Hold to delete" or "Press twice to delete"). */
export type HoldInput = "pointer" | "keyboard";

/** What you give the hook. Durations are ms; JS owns them and hands them to CSS (see `getButtonProps().style`). */
export type HoldOptions = {
  /** Runs once the hold has lasted `duration` (or on the second key press). Return a promise and the button waits. */
  onConfirm: () => void | Promise<void>;
  /** A hold that ended early, or an armed button that disarmed. */
  onCancel?: () => void;
  /** onConfirm threw or rejected. The button shows `error` either way; this is where you hear why. Without it the
   *  error goes to `reportError` (the console, error trackers): never swallowed. */
  onError?: (error: unknown) => void;
  /** How long to hold. Default 1500. 0 makes it a plain button: a click or Enter confirms at once. */
  duration?: number;
  /** How far (px) the pointer may drift outside the button before the hold cancels (fork 1). Default 40. */
  cancelDistance?: number;
  /** How long `success` (and `error`) show before going back to idle (fork 6). Default 800. */
  resultDuration?: number;
  /** How long a first key press stays armed, waiting for the second (fork 2). Default 3000. */
  armDuration?: number;
  /** Turning it on mid-hold cancels the hold. While it's on, nothing starts. */
  disabled?: boolean;
};

/** Everything the button needs. Handlers are typed for a <button>: both bodies (bar, ring) render one. */
export type HoldButtonProps = React.ButtonHTMLAttributes<HTMLButtonElement> & {
  "data-state": HoldState;
  "data-input": HoldInput;
};

/** What the hook gives back. */
export type HoldApi = {
  state: HoldState;
  /** How the button was last reached (pointer or keyboard). Also on the button as `data-input`. */
  input: HoldInput;
  /** Where the fill is heading: 0 or 1, never 0.47. The live value is in CSS, so React never renders per frame. */
  progress: 0 | 1;
  /** Ends a hold, or disarms, from outside (a route change, a modal opening). Does nothing otherwise. */
  cancel: () => void;
  /**
   * Props for the <button>: the state and timings for CSS, the pointer and keyboard handlers. Pass your own props
   * through it rather than next to it: your handlers run first (call `preventDefault()` to skip ours), styles and
   * classNames are merged, anything else you pass wins.
   */
  getButtonProps: (props?: React.ButtonHTMLAttributes<HTMLButtonElement>) => HoldButtonProps;
};
