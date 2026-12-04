// How a dismissed card leaves (decisions §22, §23). Two phases that overlap, so they read as one motion:
//
//   leave ──────────────────┐            the card travels out and fades
//            close ─────────┴──────────  its height, padding and gap close, the cards below glide up
//            ^ starts at --nc-exit-overlap of the leave (45%)
//
// A swipe leaves at its release speed (velocity-matched curve); anything else drifts out on the move role's spring.
// Every card leaves this way: swipe, X, Delete, a quick action, Clear all (staggered by order).
import * as React from "react";
import { readMs, readNumber, settled } from "~/lib/hooks/dom";
import { AT_REST_SLOPE, releaseSlope, velocityEasing } from "~/lib/hooks/motion";
import type { DismissInfo } from "../types";

export interface UseExitOptions {
  card: React.RefObject<HTMLElement | null>;
  /** Set while the card is dismissing; the exit starts when it appears. */
  info: DismissInfo | undefined;
  direction: "left" | "right" | "none";
  /** The swipe's current offset, so a swiped card leaves from where it is. */
  offset: React.RefObject<number>;
  /** Called once the card has fully left (then it's removed from the store). */
  onDone: () => void;
}

export function useExit({ card, info, direction, offset, onDone }: UseExitOptions) {
  // Latest values without re-running the exit when they change mid-flight.
  const latest = React.useRef({ info, onDone, direction });
  latest.current = { info, onDone, direction };
  // StrictMode mounts, unmounts and mounts again in dev: set on every mount, not only the first.
  const alive = React.useRef(true);
  React.useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
    };
  }, []);

  const leaving = !!info;
  React.useEffect(() => {
    if (!leaving) return;
    const el = card.current;
    const { info: why, direction: d } = latest.current;
    const done = () => alive.current && latest.current.onDone();
    if (!el || !why) {
      done();
      return;
    }
    const dir = d === "left" ? -1 : 1;
    el.style.transition = ""; // a snap-back in flight must not override the exit's transitions
    el.style.opacity = "";
    el.style.setProperty("--nc-exit-order", String(why.order ?? 0));

    let leaveMs = readMs(el, "--nc-exit-duration");
    if (why.via === "swipe") {
      // Keep the finger's speed: the remaining distance at the release velocity, then ease to rest off the edge.
      const width = el.offsetWidth;
      const distance = Math.max(1, width - Math.abs(offset.current ?? 0));
      const v = Math.max(0, why.velocity ?? 0);
      leaveMs = Math.min(leaveMs, Math.max(readMs(el, "--nc-duration-fast"), v > 0 ? (2 * distance) / v : leaveMs));
      const easing =
        releaseSlope(v, distance, leaveMs) > AT_REST_SLOPE
          ? velocityEasing(v, distance, leaveMs)
          : "var(--nc-exit-easing)";
      el.style.setProperty("--nc-leave-duration", `${Math.round(leaveMs)}ms`);
      el.style.setProperty("--nc-leave-easing", easing);
      el.dataset.exit = "leaving";
      el.style.translate = `${dir * width}px 0`;
    } else {
      el.dataset.exit = "leaving";
    }

    // Phase 2 starts part-way through the leave (plus this card's stagger), not after it.
    const delay = (why.order ?? 0) * readMs(el, "--nc-stagger");
    const overlap = readNumber(el, "--nc-exit-overlap", 0.5);
    const timer = setTimeout(
      async () => {
        if (!alive.current) return;
        el.style.blockSize = `${el.offsetHeight}px`; // pin the current height…
        void el.offsetHeight; // …flush it…
        el.dataset.exit = "closing";
        el.style.blockSize = "0px"; // …then let it close on the size role
        await settled(el);
        done();
      },
      delay + leaveMs * overlap,
    );
    return () => clearTimeout(timer);
  }, [leaving, card, offset]);
}
