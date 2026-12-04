// THE BRAIN (pass 2). No JSX, no styling: presses, time, and the state machine in types.ts.
//
// What pass 2 adds to pass 1:
//
// 1. A REAL PRESS. Pass 1 cancelled on pointerleave, so a finger drifting a few px off the button lost the hold.
//    Now the button *captures* the pointer on press: every move and the release come to it, wherever the finger goes.
//    Capture alone would remove the escape hatch every button has ("drag off to back out"), so there's a cancel
//    zone: drift more than `cancelDistance` px outside the button and the hold cancels (fork 1, option B).
//    Only the primary button starts a hold (no right-click holds), and the first pointer owns it (a second finger is
//    ignored).
//
// 2. CANCEL SLIDES BACK (fork 7). Releasing early goes through `cancelling`: the bar slides back to empty over a
//    third of the hold, then `idle`. CSS does the slide; a timer of the same length ends the state.
//
// 3. ASYNC CONFIRM, SUCCESS, ERROR (fork 6). When time's up: `confirming` while onConfirm runs (a promise is awaited),
//    then `success` (a check) or `error` for `resultDuration`, then `idle`. A rejection is never swallowed: it's
//    passed to onError.
//
// Still one timer at a time: the machine is a line, so whatever is pending (the hold, the slide back, the result)
// lives in the same ref and is cleared the same way.
import type * as React from "react";
import { useEffect, useRef, useState } from "react";
import type { HoldApi, HoldOptions, HoldState } from "./types";

/** The slide back takes this fraction of the hold (fork 7: fast, so a fumbled press can be retried at once). */
const CANCEL_FRACTION = 1 / 3;

export function useHoldToConfirm({
  onConfirm,
  onCancel,
  onError,
  duration = 1500,
  cancelDistance = 40,
  resultDuration = 800,
}: HoldOptions): HoldApi {
  const [state, setState] = useState<HoldState>("idle");
  const cancelDuration = duration * CANCEL_FRACTION;

  // Refs: things we need to remember that must not re-render anything.
  /** Whatever is scheduled next: the confirmation, the end of the slide back, or the end of success/error. */
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  /** The pointer that owns the hold, so a second finger can't take over or end it. */
  const pointer = useRef<number | null>(null);
  /** The button's box at the press, to measure how far the pointer has drifted outside it. */
  const box = useRef<DOMRect | null>(null);

  /** Go to `next` after `ms`, replacing whatever was scheduled. */
  const after = (ms: number, next: () => void) => {
    clearTimeout(timer.current);
    timer.current = setTimeout(next, ms);
  };

  const confirm = async () => {
    pointer.current = null;
    setState("confirming");
    try {
      await onConfirm(); // a plain function resolves at once; a promise keeps us in `confirming`
      setState("success");
    } catch (error) {
      setState("error");
      onError?.(error);
    }
    after(resultDuration, () => setState("idle"));
  };

  /** Ends a hold early. Exposed as `cancel`, and used by release, pointercancel and the cancel zone. */
  const cancel = () => {
    if (state !== "holding") return;
    pointer.current = null;
    setState("cancelling"); // CSS slides the bar back from wherever it is
    after(cancelDuration, () => setState("idle"));
    onCancel?.();
  };

  const onPointerDown = (e: React.PointerEvent<HTMLElement>) => {
    // Primary button only (left mouse, a finger, a pen tip), and only from rest. A press during the slide back is
    // allowed: retrying a fumbled hold shouldn't mean waiting.
    if (e.button !== 0 || pointer.current !== null) return;
    if (state !== "idle" && state !== "cancelling") return;

    if (state === "cancelling") {
      // Every press starts clean (spec §6). The bar is mid-slide; filling from there would look further along than
      // the timer is. Stop the slide where it is: cancelling a CSS transition drops the element to its resting value
      // (empty), and the `holding` render below then fills from 0.
      // (Switching to `idle` first wouldn't do it: the slide is already heading to 0, and a transition whose end
      // value equals the new value is left running.)
      for (const animation of e.currentTarget.getAnimations({ subtree: true })) animation.cancel();
    }

    pointer.current = e.pointerId;
    box.current = e.currentTarget.getBoundingClientRect();
    // Capture: moves and the release come to this button even when the pointer is elsewhere.
    e.currentTarget.setPointerCapture(e.pointerId);
    setState("holding");
    after(duration, confirm);
  };

  const onPointerMove = (e: React.PointerEvent<HTMLElement>) => {
    const b = box.current;
    if (e.pointerId !== pointer.current || !b) return;
    // Distance from the button's edge (0 while inside it), in each axis, then as a straight line.
    const dx = Math.max(b.left - e.clientX, 0, e.clientX - b.right);
    const dy = Math.max(b.top - e.clientY, 0, e.clientY - b.bottom);
    if (Math.hypot(dx, dy) > cancelDistance) cancel();
  };

  // Released, or the browser took the pointer away (a system gesture, the window losing focus): too early = cancel.
  // Capture ends by itself on release.
  const onPointerEnd = (e: React.PointerEvent<HTMLElement>) => {
    if (e.pointerId === pointer.current) cancel();
  };

  // If the component disappears, nothing scheduled may fire into nothing.
  useEffect(() => () => clearTimeout(timer.current), []);

  return {
    state,
    progress: state === "holding" || state === "confirming" || state === "success" ? 1 : 0,
    cancel,
    buttonProps: {
      // The whole visual layer reads this one attribute (see hold-to-confirm.css).
      "data-state": state,
      // One source of truth for timing: these numbers. CSS animates with them, the timers above wait for them.
      style: {
        "--hold-duration": `${duration}ms`,
        "--hold-cancel-duration": `${cancelDuration}ms`,
      } as React.CSSProperties,
      onPointerDown,
      onPointerMove,
      onPointerUp: onPointerEnd,
      onPointerCancel: onPointerEnd,
    },
  };
}
