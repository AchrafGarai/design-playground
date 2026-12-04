// Swipe to dismiss (decisions §22, §23). Reusable: cards, toasts, list rows. Spread `handlers` on the element.
//
//   pointerdown ─► pending ─(6px, mostly horizontal)─► swiping ─► release
//                    └─(mostly vertical)─► abandoned: it's a scroll
//
// While swiping the card follows the pointer 1:1 (no transition) and fades a little with distance; against the
// allowed direction it rubber-bands. On release we project where it would coast to; past half its width it's
// dismissed (the exit continues at the release speed), otherwise it springs back, also starting at the release speed.
import * as React from "react";
import { readMs } from "./dom";
import { AT_REST_SLOPE, releaseSlope, velocityEasing } from "./motion";

/* Behaviour constants. Input feel, not styling, so they live here rather than in tokens.css. */
/** Movement before the gesture picks an axis. */
const SLOP_PX = 6;
/** Per-ms deceleration for the release projection (UIScrollView-style): projected = offset + v × 99ms. */
const DECELERATION = 0.99;
const PROJECTION_MS = DECELERATION / (1 - DECELERATION);
/** Dismiss when the projected position passes this fraction of the card's width. */
const DISMISS_FRACTION = 0.5;
/** Rubber band against the allowed direction: resistance, and its limit as a fraction of the width. */
const RUBBER_BAND = 0.55;
const RUBBER_LIMIT_FRACTION = 0.1;
/** How much the card fades over a full-width drag (it never fades completely while held). */
const DRAG_FADE = 0.35;
/** Velocity is measured over the last this-many ms. */
const VELOCITY_WINDOW_MS = 100;

const rubberBand = (d: number, limit: number) => (d * limit * RUBBER_BAND) / (limit + RUBBER_BAND * d);

interface Gesture {
  pointerId: number;
  x0: number;
  y0: number;
  phase: "pending" | "swiping";
  samples: { t: number; x: number }[];
  /** The card's width, read once when the swipe starts (it can't change mid-gesture). */
  width: number;
}

export interface UseSwipeOptions {
  card: React.RefObject<HTMLElement | null>;
  direction: "left" | "right" | "none";
  disabled: boolean;
  /** Called when a release resolves to dismiss, with the release velocity (px/ms along the direction). */
  onDismiss: (velocity: number) => void;
  /** Elements inside that never start a swipe. Default: every control and field. */
  ignore?: string;
  /** Custom properties (on the element) for the spring back: its duration and easing, and the opacity's. */
  tokens?: { duration: string; easing: string; fadeDuration?: string; fadeEasing?: string };
}

const CONTROLS = "button, a, input, textarea, select, [contenteditable='true']";
/** Without tokens the spring back is a plain ease (the element can set these properties to tune it). */
const DEFAULT_TOKENS = { duration: "--swipe-duration", easing: "--swipe-easing" };

export function useSwipe({
  card,
  direction,
  disabled,
  onDismiss,
  ignore = CONTROLS,
  tokens = DEFAULT_TOKENS,
}: UseSwipeOptions) {
  const gesture = React.useRef<Gesture | null>(null);
  /** Current offset in px (signed, screen axis). Read by the exit so a swiped card leaves from where it is. */
  const offset = React.useRef(0);
  const [swiping, setSwiping] = React.useState(false);
  const dir = direction === "left" ? -1 : 1;

  /* The release of a swipe must not count as a click (it would expand the card). Rather than a timer (which relies
     on pointerup and click landing in the same task, not guaranteed across engines), swallow the next click on the
     card, whenever it comes, in the capture phase. Cleared on the next pointerdown in case no click follows. */
  const unswallow = React.useRef<(() => void) | null>(null);
  const swallowNextClick = (el: HTMLElement) => {
    unswallow.current?.();
    const swallow = (ev: Event) => {
      ev.stopPropagation();
      ev.preventDefault();
      unswallow.current?.();
    };
    el.addEventListener("click", swallow, { capture: true });
    unswallow.current = () => {
      el.removeEventListener("click", swallow, { capture: true });
      unswallow.current = null;
    };
  };

  // A programmatic dismiss (notify.dismiss, a socket…) can land mid-drag: the exit now owns the card. Drop the
  // gesture, so pointer moves stop writing translate/opacity and the release doesn't spring the card back.
  const disabledRef = React.useRef(disabled);
  disabledRef.current = disabled;
  React.useEffect(() => {
    if (!disabled) return;
    const g = gesture.current;
    gesture.current = null;
    const el = card.current;
    if (g?.phase === "swiping" && el) {
      if (el.hasPointerCapture(g.pointerId)) el.releasePointerCapture(g.pointerId);
      delete el.dataset.swiping;
      setSwiping(false);
    }
  }, [disabled, card]);

  const onPointerDown = (e: React.PointerEvent<HTMLElement>) => {
    unswallow.current?.();
    if (direction === "none" || disabledRef.current || e.button !== 0 || !e.isPrimary) return;
    // Controls and fields inside the card never start a swipe (brief item 21). A swipe's release never counts as a
    // click either (swallowNextClick), so a big button covering the card can be left out of `ignore`.
    if ((e.target as HTMLElement).closest(ignore)) return;
    gesture.current = {
      pointerId: e.pointerId,
      x0: e.clientX,
      y0: e.clientY,
      phase: "pending",
      samples: [{ t: e.timeStamp, x: e.clientX }],
      width: 0,
    };
  };

  const onPointerMove = (e: React.PointerEvent<HTMLElement>) => {
    const g = gesture.current;
    const el = card.current;
    if (!g || !el || g.pointerId !== e.pointerId || disabledRef.current) return;
    const dx = e.clientX - g.x0;
    const dy = e.clientY - g.y0;
    if (g.phase === "pending") {
      if (Math.hypot(dx, dy) < SLOP_PX) return;
      if (Math.abs(dy) > Math.abs(dx)) {
        gesture.current = null; // vertical first: the panel scrolls
        return;
      }
      g.phase = "swiping";
      g.width = el.offsetWidth; // one layout read per gesture, not one per move
      el.setPointerCapture(e.pointerId); // the drag survives the pointer leaving the card
      el.dataset.swiping = "";
      el.style.transition = ""; // drop any snap-back still in flight: the card is in the hand again
      setSwiping(true);
    }
    g.samples.push({ t: e.timeStamp, x: e.clientX });
    while (g.samples.length > 2 && e.timeStamp - (g.samples[0]?.t ?? 0) > VELOCITY_WINDOW_MS) g.samples.shift();
    const width = g.width;
    const along = dx * dir;
    const shown = along >= 0 ? along : -rubberBand(-along, width * RUBBER_LIMIT_FRACTION);
    offset.current = shown * dir;
    el.style.translate = `${offset.current}px 0`;
    el.style.opacity = String(1 - DRAG_FADE * Math.min(1, Math.max(0, shown) / width));
  };

  const release = (e: React.PointerEvent<HTMLElement>, cancelled: boolean) => {
    const g = gesture.current;
    gesture.current = null;
    const el = card.current;
    if (!g || !el || g.phase !== "swiping" || g.pointerId !== e.pointerId || disabledRef.current) return;
    swallowNextClick(el);
    delete el.dataset.swiping;
    setSwiping(false);

    const first = g.samples[0];
    const last = g.samples[g.samples.length - 1];
    const dt = first && last ? last.t - first.t : 0;
    const velocity = !cancelled && first && last && dt > 0 ? ((last.x - first.x) / dt) * dir : 0; // along, px/ms
    const along = offset.current * dir;
    if (along > 0 && along + velocity * PROJECTION_MS >= g.width * DISMISS_FRACTION) {
      onDismiss(velocity);
      return;
    }

    // Spring back. A release that was moving starts back at that speed (velocity-matched curve); one at rest uses
    // the `tokens` spring, like every other movement of the element.
    const ms = readMs(el, tokens.duration, 300);
    const distance = Math.abs(offset.current);
    // Speed toward 0 (positive when the release was already heading back), in screen px/ms.
    const towardRest = -Math.sign(offset.current) * velocity * dir;
    const easing =
      releaseSlope(towardRest, distance, ms) > AT_REST_SLOPE
        ? velocityEasing(towardRest, distance, ms)
        : `var(${tokens.easing}, ease)`;
    const fade = tokens.fadeDuration
      ? `var(${tokens.fadeDuration}) var(${tokens.fadeEasing ?? tokens.easing}, ease)`
      : `${ms}ms ease`;
    el.style.transition = `translate ${ms}ms ${easing}, opacity ${fade}`;
    offset.current = 0;
    el.style.translate = "";
    el.style.opacity = "";
    // Hand translate back to the stylesheet once the spring-back ends (opacity may end first: keep listening).
    const done = (ev: TransitionEvent) => {
      if (ev.propertyName !== "translate") return;
      el.removeEventListener("transitionend", done);
      if (!el.dataset.swiping) el.style.transition = "";
    };
    el.addEventListener("transitionend", done);
  };

  return {
    swiping,
    offset,
    handlers: {
      onPointerDown,
      onPointerMove,
      onPointerUp: (e: React.PointerEvent<HTMLElement>) => release(e, false),
      onPointerCancel: (e: React.PointerEvent<HTMLElement>) => release(e, true),
    },
  };
}
