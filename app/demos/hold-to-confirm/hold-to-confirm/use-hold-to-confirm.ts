// THE BRAIN. No JSX, no styling, no knowledge of the bar or the ring: presses, keys, time, and the state machine
// drawn in types.ts. Both bodies (hold-to-confirm.tsx, hold-ring.tsx) spread getButtonProps() on a <button> and let
// CSS read `data-state`. Built in passes (ROADMAP.md); what each part is for:
//
// 1. A REAL PRESS. The button *captures* the pointer on press, so every move and the release come to it wherever the
//    finger goes: drifting a few px off doesn't lose the hold. Capture alone would remove the escape hatch every
//    button has ("drag off to back out"), so there's a cancel zone: drift more than `cancelDistance` px outside the
//    button and the hold cancels (fork 1, B). Primary button only; the first pointer owns the hold.
//
// 2. TIME IS SPLIT BETWEEN CSS AND JS (fork 3, A). CSS draws the fill (a transition over --hold-duration, on the
//    compositor, never a React render per frame); a timer of the same length confirms. Both read the same number:
//    the hook writes it into the button's style. Releasing early slides the bar back (`cancelling`, fork 7).
//
// 3. ASYNC CONFIRM. `confirming` while onConfirm runs (a promise is awaited), then `success` or `error` for
//    `resultDuration`, then `idle` (fork 6). A rejection is never swallowed: it goes to onError, or to reportError
//    (the console, error trackers) if there is no onError.
//
// 4. THE KEYBOARD PATH (fork 2, C). Holding a key for 1.5s is a timed motor task (WCAG 2.5), so from the keyboard
//    the first press *arms* ("Press again to delete") and the second confirms. Esc, focus leaving or 3s disarm.
//    Key presses are told apart from pointer clicks by listening to `click`: Enter, Space and a screen reader's
//    "activate" all become a click with `detail === 0`; a real mouse/touch click has `detail >= 1` and the hold
//    already handled it. `input` (also `data-input`) says how the button was last reached, for the label.
//
// 5. THE LIVE STATE IS A REF. React state is a *copy* for rendering: it changes on the next render, while a timer or
//    an event handler may run before that render, holding the values of an older one. So every decision reads
//    `live.current`, written at the same moment as the state (`go`). That is what makes confirm fire once: a release
//    landing in the same instant as the timer sees `confirming` and does nothing. (Spec: the drift guard.)
//
// 6. THE EDGES (spec §6): the tab hidden mid-hold, `disabled` flipping on, focus leaving, the long-press context menu
//    on touch, unmounting mid-confirm, `duration={0}` (a plain button: a click or Enter confirms at once).
import type * as React from "react";
import { useEffect, useRef, useState } from "react";
import { mergeProps } from "~/lib/hooks/merge-props";
import type { HoldApi, HoldButtonProps, HoldInput, HoldOptions, HoldState } from "./types";

/** The slide back takes this fraction of the hold (fork 7: fast, so a fumbled press can be retried at once). */
const CANCEL_FRACTION = 1 / 3;

/** States a new press may start from. A press mid-slide-back or on an armed button starts clean. */
const READY: readonly HoldState[] = ["idle", "cancelling", "armed"];
/** States where the outcome is decided or shown: presses are ignored, and confirm never runs twice. */
const BUSY: readonly HoldState[] = ["confirming", "success", "error"];

type Press = React.PointerEvent<HTMLButtonElement>;

export function useHoldToConfirm({
  onConfirm,
  onCancel,
  onError,
  duration = 1500,
  cancelDistance = 40,
  resultDuration = 800,
  armDuration = 3000,
  disabled = false,
}: HoldOptions): HoldApi {
  const [state, setState] = useState<HoldState>("idle");
  const [input, setInput] = useState<HoldInput>("pointer");
  const instant = duration <= 0;
  const cancelDuration = duration * CANCEL_FRACTION;

  // Refs: things we need to remember that must not re-render anything.
  /** The state as of *now* (see 5 above). `state` is the copy React renders. */
  const live = useRef<HoldState>("idle");
  /** Whatever is scheduled next: the confirmation, the end of the slide back or the arm window, the end of a result. */
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  /** The pointer that owns the hold, so a second finger can't take over or end it. */
  const pointer = useRef<number | null>(null);
  /** The button's box at the press, to measure how far the pointer has drifted outside it. */
  const box = useRef<DOMRect | null>(null);
  /** False once unmounted: an onConfirm that settles later must not schedule anything. */
  const mounted = useRef(true);
  /** The latest callbacks: a timer started three renders ago still calls today's onConfirm. */
  const callbacks = useRef({ onConfirm, onCancel, onError });
  callbacks.current = { onConfirm, onCancel, onError };

  const go = (next: HoldState) => {
    live.current = next;
    setState(next);
  };

  /** Go to `next` after `ms`, replacing whatever was scheduled. One timer at a time: the machine is a line. */
  const after = (ms: number, next: () => void) => {
    clearTimeout(timer.current);
    timer.current = setTimeout(next, ms);
  };

  const confirm = async () => {
    if (BUSY.includes(live.current)) return; // fires once, whoever asks second (timer, release, a second key press)
    clearTimeout(timer.current); // from `armed`, the arm window is still pending
    pointer.current = null;
    go("confirming");
    let failed = false;
    try {
      await callbacks.current.onConfirm(); // a plain function resolves at once; a promise keeps us in `confirming`
    } catch (error) {
      failed = true;
      const { onError } = callbacks.current;
      if (onError) onError(error);
      else reportError(error); // no handler: it still surfaces (console, error tracking), never silently lost
    }
    if (!mounted.current) return;
    go(failed ? "error" : "success");
    after(resultDuration, () => go("idle"));
  };

  /** Ends a hold early, or disarms. Exposed as `cancel`; used by release, the cancel zone, Esc, blur, a hidden tab. */
  const cancel = () => {
    if (live.current === "holding") {
      pointer.current = null;
      go("cancelling"); // CSS slides the bar back from wherever it is
      after(cancelDuration, () => go("idle"));
      callbacks.current.onCancel?.();
    } else if (live.current === "armed") {
      clearTimeout(timer.current);
      go("idle");
      callbacks.current.onCancel?.();
    }
  };
  // For listeners registered once (visibilitychange): always this render's cancel.
  const cancelRef = useRef(cancel);
  cancelRef.current = cancel;

  /** Every press starts clean (spec §6), even if the bar is mid-move: sliding back, or draining while armed.
   *  Cancelling a running CSS transition or animation drops the element to its resting value (empty).
   *  (Switching to `idle` first wouldn't do it: the slide is already heading to 0, and a transition whose end value
   *  equals the new value is left running. A drain removed mid-way made the bar jump to full.) */
  const resetMotion = (button: HTMLElement) => {
    for (const animation of button.getAnimations({ subtree: true })) animation.cancel();
  };

  // ---- pointer: the hold ----

  const onPointerDown = (e: Press) => {
    if (instant || e.button !== 0 || pointer.current !== null) return; // primary button, first pointer only
    if (disabled || !READY.includes(live.current)) return;
    resetMotion(e.currentTarget);
    setInput("pointer");
    pointer.current = e.pointerId;
    box.current = e.currentTarget.getBoundingClientRect();
    // Capture: moves and the release come to this button even when the pointer is elsewhere.
    e.currentTarget.setPointerCapture(e.pointerId);
    go("holding");
    after(duration, confirm);
  };

  const onPointerMove = (e: Press) => {
    const b = box.current;
    if (e.pointerId !== pointer.current || !b) return;
    // Distance from the button's edge (0 while inside it), in each axis, then as a straight line.
    const dx = Math.max(b.left - e.clientX, 0, e.clientX - b.right);
    const dy = Math.max(b.top - e.clientY, 0, e.clientY - b.bottom);
    if (Math.hypot(dx, dy) > cancelDistance) cancel();
  };

  // Released, or the browser took the pointer away (a system gesture, a scroll it decided on): too early = cancel.
  // At 99% too: there is no "close enough". Capture ends by itself on release.
  const onPointerEnd = (e: Press) => {
    if (e.pointerId === pointer.current) cancel();
  };

  // A long press on touch opens the context menu (and then cancels the pointer). Not during a hold.
  const onContextMenu = (e: React.MouseEvent<HTMLButtonElement>) => {
    if (pointer.current !== null) e.preventDefault();
  };

  // ---- keyboard: press twice ----

  const onClick = (e: React.MouseEvent<HTMLButtonElement>) => {
    if (disabled) return;
    if (instant) {
      if (READY.includes(live.current)) confirm(); // duration 0: a plain button, from any input
      return;
    }
    if (e.detail !== 0) return; // a real mouse/touch click: the hold above already dealt with it
    setInput("keyboard"); // a screen reader's "activate" lands here without any focus-visible: say "press twice"
    if (live.current === "armed") {
      confirm();
    } else if (READY.includes(live.current)) {
      resetMotion(e.currentTarget);
      go("armed"); // the label asks for a second press; CSS drains the bar over the window
      after(armDuration, cancel); // safe from a timer: cancel reads live.current, not this render's state
    }
  };

  const onKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>) => {
    // Holding Enter down auto-repeats, and every repeat is a click: arm, confirm, without ever letting go. A press
    // counts once; the repeats are dropped. (Space only clicks on keyup, so it can't repeat into a confirm.)
    if (e.repeat && (e.key === "Enter" || e.key === " ")) e.preventDefault();
    if (e.key === "Escape" && (live.current === "holding" || live.current === "armed")) {
      e.preventDefault(); // ours: a dialog around the button shouldn't close too
      e.stopPropagation();
      cancel();
    }
  };

  const onFocus = (e: React.FocusEvent<HTMLButtonElement>) => {
    // Reached with Tab → keyboard label. Focused by a click → keep the pointer label.
    setInput(e.currentTarget.matches(":focus-visible") ? "keyboard" : "pointer");
  };

  // Focus left: an armed button's next Enter would land somewhere else, and a hold whose button lost focus (an alert,
  // a window switch) is no longer the person's intent. Both end.
  const onBlur = () => cancel();

  // ---- the edges ----

  useEffect(() => {
    mounted.current = true;
    // A hidden tab throttles timers but not CSS: the bar would fill while the confirm waits. Cancel instead.
    const onVisibility = () => {
      if (document.hidden) cancelRef.current();
    };
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      mounted.current = false;
      document.removeEventListener("visibilitychange", onVisibility);
      clearTimeout(timer.current); // nothing scheduled may fire into nothing
    };
  }, []);

  // `disabled` turning on mid-hold (the item was deleted elsewhere, a form went invalid) cancels at once.
  useEffect(() => {
    if (disabled) cancelRef.current();
  }, [disabled]);

  const busy = BUSY.includes(state);
  const ours: HoldButtonProps = {
    type: "button",
    disabled,
    // While the outcome is decided and shown, presses are ignored. aria-disabled (not `disabled`) so the button keeps
    // focus: a keyboard user isn't thrown back to the top of the page mid-delete.
    "aria-disabled": busy || undefined,
    // The whole visual layer reads these two attributes (see hold-to-confirm.css).
    "data-state": state,
    "data-input": input,
    // One source of truth for timing: these numbers. CSS animates with them, the timers above wait for them.
    style: {
      "--hold-duration": `${Math.max(duration, 0)}ms`,
      "--hold-cancel-duration": `${Math.max(cancelDuration, 0)}ms`,
      "--hold-arm-duration": `${armDuration}ms`,
    } as React.CSSProperties,
    onPointerDown,
    onPointerMove,
    onPointerUp: onPointerEnd,
    onPointerCancel: onPointerEnd,
    onContextMenu,
    onClick,
    onKeyDown,
    onFocus,
    onBlur,
  };

  return {
    state,
    input,
    progress: state === "holding" || busy ? 1 : 0,
    cancel,
    getButtonProps: (props) => mergeProps(ours, props),
  };
}
