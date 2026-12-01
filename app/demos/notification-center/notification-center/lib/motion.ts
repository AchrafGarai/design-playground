// Velocity-matched easing (decisions §23).
//
// CSS springs (our linear() tokens) always start from rest. That's right for anything the user didn't throw, but
// after a swipe the card would stop dead on release and then accelerate again: the "robotic" hitch. A cubic-bezier
// whose first control point has slope = release velocity continues the finger's speed exactly, then eases to rest.
// This is the one place where motion is computed instead of read from a token, and only because CSS can't pass a
// starting velocity to a transition.

/** Control-point x for the start of the curve: the slope there is y1 / VELOCITY_X1. */
const VELOCITY_X1 = 0.25;
/** The end of the curve: arrive at rest, like the move role's spring tail. */
const SETTLE_X2 = 0.5;

/**
 * @param velocity release speed along the motion, px/ms (negative = moving away from the target)
 * @param distance px still to travel (> 0)
 * @param duration ms the transition will take
 * @returns a cubic-bezier() whose initial speed equals `velocity`
 */
export function velocityEasing(velocity: number, distance: number, duration: number) {
  const slope = distance > 0 ? (velocity * duration) / distance : 0; // progress per unit time at t = 0
  const y1 = Math.max(-0.5, Math.min(1, slope * VELOCITY_X1));
  return `cubic-bezier(${VELOCITY_X1}, ${y1.toFixed(3)}, ${SETTLE_X2}, 1)`;
}

/** Below this initial slope the release is effectively at rest: use the token spring instead (uniform feel). */
export const AT_REST_SLOPE = 0.5;

export const releaseSlope = (velocity: number, distance: number, duration: number) =>
  distance > 0 ? Math.abs((velocity * duration) / distance) : 0;
