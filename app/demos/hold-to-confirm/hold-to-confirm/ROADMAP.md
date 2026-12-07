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

## Pass 3: the keyboard path ✅
From a keyboard there is no hold: the first press *arms* (`armed`, "Press again to delete", the bar drains over 3s),
the second confirms. Esc, focus leaving or 3s disarm (`onCancel`). Key presses are told apart from pointer clicks by
`click` with `detail === 0` (Enter, Space, a screen reader's activate); held-Enter repeats are dropped. The label
follows the input (`data-input`: `:focus-visible` on focus = keyboard, a pointer press = pointer); every string is in
`labels.ts` (`holdLabels("delete")`), and all labels share one grid cell so the button never resizes.
`getButtonProps(yours)` merges your handlers with ours (shared `mergeProps`). Any press starts from empty, even mid-drain.
Forks decided: **2 → C** (press twice), **disarm on Esc, blur or 3s**.

## Styling pass ✅ (done after pass 3)
The portfolio `.btn`: 40px, 12px radius, `line-strong` hairline, 15px/500 contrast text, 1px springy lift on hover
(idle only), a 0.97 squeeze for the whole hold. Colours read the shell's variables first (`--contrast`, `--bg-200`,
`--line-strong`, `--ease-*`) with raw fallbacks, so it follows light/dark by itself; the only own colour is
`--hold-danger` (#b71c1c light, 4.94:1 on its tint over the stage; #ff8a80 dark, 5.58:1). Label turns danger while
holding, armed, confirming, error; error also turns the border. Success: the fill turns neutral and the check draws in.
Reduced motion drops lift, squeeze and the draw, keeps the fill. Demo laid out like the notification center: button up,
log and a `.chip` toggle (aria-pressed) down. Left for later: a danger-free (neutral) variant, sizes.

## Pass 4: robustness (spec §6) ✅
The drift guard is a ref, not transitionend: the live state lives in `live.current` (written with the React state),
and every decision reads it, so confirm fires once and a timer never acts on a stale render. A hidden tab, `disabled`
turning on and focus leaving cancel; the long-press context menu is blocked during a hold; `duration={0}` is a plain
button; an onConfirm settling after unmount schedules nothing; with no `onError`, a failure goes to `reportError`.
While confirming the button is `aria-disabled` (keeps focus), not `disabled`.

## Pass 5: accessibility and motion ✅
Fork 5 → C: silent while filling; a polite live region *next to* the button (inside, it would join the name)
announces armed, done and failed. Fork 4 → A: under reduced motion progress moves in 4 steps (`steps()` on the same
transitions, `--hold-reduced-steps`); the slide back is instant; lift, squeeze, shake, breathing and the check
drawing go. Failure is shown too, not only announced: "Couldn't delete" replaces the label.

## Pass 6: the ring body ✅
`hold-ring.tsx`: a 56px round, icon-only button; a track and an arc (`pathLength="1"`, dash `1 2` so empty shows no
sliver, round caps away from rest so full shows no seam), rotated to start at 12. The hook was untouched. What both
bodies share moved to `body.tsx` (prop split, labels, check, live region). Icon only, never nameless: the labels are
in the button, visually hidden, and appear as a caption under the ring when they matter to someone looking (armed,
failed) or always with `showLabel`.

## Pass 7: final demo, docs, tests, registry ✅
Demo laid out like the notification center: both bodies side by side (stacked on narrow screens), duration chips
(0.8 / 1.5 / 3s), "Make it fail", the log, and the install command, which moved to `~/design-system`
(`<InstallCommand name>`) so both component demos share it. README with options, states, behaviour, theme and
"what it doesn't do". Browser tests (`tests/browser/hold-to-confirm.test.tsx`): names, full hold, early release,
right-click, cancel zone, press twice, Esc and Tab disarm, failure, focus loss. Registry item
`/r/hold-to-confirm.json`. Status: ready.

## Pass 8: one behaviour, sizes that fit ✅
The two bodies now behave alike: the same lift and hover fill, the same press scale, a red wash while the progress
runs (the ring's disc tints as the bar's fill grows), the hairline (border / track) red on error, neutral on success.
The bar takes an optional `icon`, the one the ring shows alone. Sizes (`data-size`): sm 32px = the playground's
`.btn` to the pixel (height, 13px type, 9px radius; tested), md 36px = shadcn's default (and the default), lg 40px;
the ring is as tall as the bar, or xl 56px. `theme="shadcn"` maps every colour and the radius to a shadcn project's
variables (tested). The bar shrinks in a narrow column with an ellipsis. The demo shows the large pair, then the
small pair next to a plain `.btn` Archive (undoable, so not held).

## Pass 9: pills and a secondary variant ✅
Every bar is a pill (radius 999px, both themes). `variant="secondary"` (`data-variant`): a filled `--bg-200` surface,
no hairline, `--bg-300` on hover and success, for a row of quiet buttons (shadcn's secondary in that theme). The red
wash mixes into the surface (`--hold-wash` for the ring's disc; `--hold-tint` 12% / 16% dark), so it reads the same
on both variants. Every button in the demo is a secondary pill, large and small; outline stays the component's default.

## Pass 10: a real case ✅
The demo is now a project list, not a button on a stage: a `.card` with the portfolio's `.rows`, a `label` heading
with the count, a small secondary HoldRing at the end of each row (delete that project, described by its name via
`aria-describedby`) and a "Delete all projects" row with the bar. A delete shows its check, then the row folds away
(a 1fr → 0fr grid row); deleting everything leaves an empty state with "Restore the samples" (`.btn .btn-secondary
.btn-pill`). The ring gained `captionPlacement="start"`: in a list row the hint ("Press again to delete") is a small
bubble before the ring, not a caption that covers the next row. The design system gained `.card`, `.btn-secondary`
and `.btn-pill`, so nothing on the page has its own colours or sizes. Tests rewritten around the list (11).

## Pass 11: deploy, not delete ✅
Holding to delete a project felt risky as the showcase, so the demo is now a queue of pending releases: a ring per
service deploys it ("Web app v2.4.1 is live"), "Deploy everything" uses the bar, a deployed row leaves the queue, and
the empty state is "Everything is live". The component gained `tone`: `"danger"` (default, the red wash) or
`"neutral"` (the wash and arc in the text colour, for weighty acts that aren't destructive); an error is red either
way (`--hold-tone` for the hold, `--hold-danger` for errors). The `.card` now uses a new `--raised` token, so it
sits above the stage in dark mode too (on `--bg` it looked sunk there).

## Pass 12: a keyboard list ✅
The rings are one tab stop, through the shared `useRovingFocus` (as in the notification center): ↑ ↓ move between
rows, Home and End jump, Enter twice deploys, Tab goes on to "Deploy everything". Moving away disarms (it's a blur).
When a row leaves, focus goes to the next row (or the previous one at the end); an empty queue focuses "Queue the
samples again", which hands focus back to the first ring. The keys are written in the card's header (`kbd.key`), and
each ring is described by its service, version and that hint. The bodies now take `ref` (merged with ours).
Then simpler: no row numbers, shorter meta, and the design system's new `.card-list` (hairlines edge to edge, the
focused row tinted) in place of the portfolio's link list.

## Pass 13: say what the wait is ✅
After the second press the button waits for `onConfirm` before the check (a check that turned into "Couldn't deploy"
would lie), but the wait was silent. A `working` label ("Deploying…") now shows at once in the bar or the ring's
bubble and is announced, the button is `aria-busy`, and the pulse starts after 150ms (was 300ms).

## Pass 14: simpler ✅
The demo card is two releases and "Deploy everything", the footer a `.card-row` like the others; 13px names, 11px
meta (as the sidebar's), the keyboard hint for screen readers only. Every hairline is `--line`, the sidebar's,
buttons included. Code: one list in the demo (a row's `leaving` flag instead of a second set), a `ReleaseRow`, a
plainer focus hand-off; in the component, labels and announcements from one list each, one error rule, one busy rule,
label visibility as default + overrides, shorter headers. Behaviour unchanged (16 browser tests).

## Pass 15: a call to action ✅
`variant="primary"`: filled with a new `--accent-fill` (the orb blue, #1a6fe8, in both themes) and white
`--on-accent` text, 4.7:1 light and dark (the dark theme's `--accent` is a light blue: white on it is 2.2:1). The hold
washes black over the blue (20%), which only raises the label's contrast; an error keeps the label and shows in the
red hairline and the shake. `tone="accent"` echoes it on quiet buttons, in one place only: the progress (the arc, or the
bar's fill) is that blue, and stays blue around the check when done; the button and the check stay black. In the demo, "Deploy everything" is primary and the rows' rings are accent.

## Pass 16: the user's theme by default ✅
`theme` now defaults to `"shadcn"`: installed, the button follows the project's own variables (`--primary` for the
primary fill and the accent progress, `--foreground`, `--input`…), with shadcn's stock neutral values as fallbacks.
The playground's look, blue included, is opt-in (`theme="portfolio"`), and the demo passes it. One
`--hold-accent` / `--hold-on-accent` / `--hold-accent-wash` per theme replaces the shadcn-plus-primary rule.

## Pass 17: the finger covers the ring ✅
On a phone the thumb sits on the 32px ring, right on the arc. On touch screens (`pointer: coarse`) the ring's touch
area is now 44px (an invisible ring; the look is unchanged), and while holding the ring grows into a halo (1.6×) past
the fingertip, so the arc stays in sight; the button keeps its size. A first try showed the caption as a filling
bubble beside the ring; the halo replaced it (simpler, and the progress stays where the eye already is). Found on the way: a press whose pointer was already gone made `setPointerCapture` throw after the
hook had recorded the pointer, which locked the button; the hook now captures first. In the demo, "Deploy
everything" no longer truncates beside the bar on a phone.
