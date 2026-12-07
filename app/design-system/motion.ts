// The design system's curves for Motion (JS), the same numbers as the --ease-* tokens in tokens.css (tested).
// Pick by what moves, as tokens.css says: spring/snap for small things, out for big surfaces and fades, loop for idle.
export const ease = {
  out: [0.4, 0, 0.2, 1],
  spring: [0.4, 0, 0.2, 1.8],
  snap: [0.4, 0, 0.2, 2.4],
  loop: [0.4, 0, 0.6, 1],
} as const satisfies Record<string, readonly [number, number, number, number]>;

/** A small thing moving: the spring curve, the length of the portfolio's lifts. */
export const springMove = { duration: 0.4, ease: ease.spring } as const;
