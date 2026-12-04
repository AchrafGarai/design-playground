# Hold to confirm: the passes

Built in passes, smallest first. Each pass adds one idea, fully commented, and leaves a working button.
The full spec (forks, state machine, edge cases, tokens) is `docs/hold-to-confirm.md`. **The forks are yours to
decide**: each pass lists the ones it needs, decided before it starts.

## Pass 1: bare bones ✅
Pointer hold only. `data-state` idle | holding; CSS fills the bar (linear, over `--hold-duration`); a `setTimeout`
started in the same instant confirms. Release, leave or pointercancel → clear the timer, snap back.
Forks decided: **3 → A** (CSS transition + timer), **1 → cancel on leave for now**.

## Pass 2: a real press, and the whole state machine ✅
Six states (`idle holding cancelling confirming success error`), one `data-state` each. Pointer capture + a 40px
cancel zone, primary button only, first pointer owns the hold. An early release slides the bar back over a third of
the hold (`cancelling`); a press mid-slide starts clean. `onConfirm` may be async (`confirming`), then a check
(`success`) or `error` (passed to `onError`, never swallowed) for 800ms. `progress` and `cancel()` on the API; the
hook hands its timings to CSS (`buttonProps.style`). `touch-action: none` so touch holds don't scroll.
Forks decided: **1 → B** (capture + cancel zone), **7 → slide back fast**, **6 → yes, a default check**.

## Pass 4: the keyboard path
Fork 2. Labels per input modality ("Hold to delete" / "Press twice to delete") in `labels.ts`. Prop getter
(`getButtonProps`) that merges the consumer's handlers.
Forks: 2.

## Pass 5: robustness (spec §6)
Timer / transitionend drift guard (`fired` ref), hidden tab cancels, `disabled` mid-hold, focus loss, `duration={0}`,
context menu and text selection on touch. One decisions entry per case.

## Pass 6: accessibility and motion
What a screen reader hears (fork 5), reduced motion (fork 4).
Forks: 4, 5.

## Pass 7: styling and tokens
The design-system look, the full token set (spec §7), the danger variant. Tokens audit: no literal values.

## Pass 8: the ring body
`hold-ring.tsx`: an SVG ring, same hook, untouched. If the hook needs changing, it leaked something.

## Pass 9: the demo as docs
Both bodies side by side, a duration slider, the state diagram, a keyboard section, "what this does not do".
Tests, and the shadcn registry entry.
