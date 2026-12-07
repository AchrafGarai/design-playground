# Hold to confirm

A button you press and **hold** to confirm a weighty action (delete, deploy, send), instead of a confirm dialog. A dialog interrupts,
steals focus and trains people to click "Yes" without reading; a hold can't happen by accident, and the thing it acts
on stays in view. One headless hook, two bodies:

| Body | Shape | Use |
|---|---|---|
| `HoldToConfirm` | a bar that fills behind the label | delete, deploy, send, publish |
| `HoldRing` | a round, icon-only button with a ring that fills | toolbars, list rows, lock screens |

Plain CSS themed by tokens; no dependencies beyond React.

## Install

```bash
npx shadcn@latest add https://<this-site>/r/hold-to-confirm.json
```

It copies this folder into your components folder (with the one shared helper it uses, `hooks/merge-props.ts`).

## Use

```tsx
import { HoldRing, HoldToConfirm, holdLabels } from "./hold-to-confirm";

<HoldToConfirm
  labels={holdLabels("delete", "Deleted", "Deleting…")}
  onConfirm={() => api.delete(id)} // may return a promise: the button waits
  onError={(error) => toast(String(error))}
/>

<HoldRing labels={holdLabels("delete", "Deleted")} onConfirm={remove}>
  <TrashIcon />
</HoldRing>
```

Or build your own body on the hook: spread `getButtonProps()` on a `<button>` and style `data-state`.

```tsx
const { state, input, cancel, getButtonProps } = useHoldToConfirm({ onConfirm });
<button {...getButtonProps({ className: "mine", onClick: track })} />; // your handlers are merged, not replaced
```

## Options

| Option | Default | |
|---|---|---|
| `onConfirm` | | runs once the hold completes (or on the second key press); a promise keeps it in `confirming` |
| `onCancel` | | a hold that ended early, or an armed button that disarmed |
| `onError` | `reportError` | `onConfirm` threw or rejected. Never swallowed |
| `duration` | `1500` | ms to hold. `0` makes it a plain button |
| `cancelDistance` | `40` | px the pointer may drift outside the button before the hold cancels |
| `resultDuration` | `800` | ms the check (or the error) shows |
| `armDuration` | `3000` | ms a first key press stays armed |
| `disabled` | `false` | turning it on mid-hold cancels |
| `labels` | `holdLabels()` | every string: `hold`, `press`, `armed`, `working`, `done`, `failed`. `working` shows and is announced while a promise from `onConfirm` runs (the button is `aria-busy`) |
| `size` | `"md"` | `sm` 32px (the playground's `.btn`, shadcn `sm`), `md` 36px (shadcn's default), `lg` 40px; the ring also `xl` 56px |
| `variant` | `"outline"` | `"secondary"`: a soft filled surface, no hairline, for a row of quiet buttons; `"primary"`: the call to action, filled with the page's `--accent-fill` and white `--on-accent` text, the hold deepens the blue (it ignores `tone`) |
| `tone` | `"danger"` | `"neutral"`: the hold tints in the text colour, for acts that aren't destructive (deploy, send); `"accent"`: the same, but the progress (arc or fill) is `--accent-fill`, and stays blue around the check, to echo a primary button. Errors stay red |
| `theme` | `"shadcn"` | your project's shadcn/ui variables, so it follows your theme; `"portfolio"`: the playground's own tokens and blue |
| `icon` (bar) | | an icon before the label, the same one the ring shows alone |
| `showLabel` (ring) | `false` | keep the caption under the ring visible |
| `captionPlacement` (ring) | `"below"` | `"start"`: the hint as a bubble before the ring, for the end of a list row |

Any other `<button>` attribute (`className`, `aria-describedby`, handlers, `tabIndex`) and `ref` pass through, merged
with ours, so a roving-focus hook can drive a list of rings (the demo uses `useRovingFocus`).

## States

`idle → holding → confirming → success | error → idle`, with `cancelling` (the slide back after an early release)
and `armed` (the keyboard's first press). One `data-state` value on the button; the whole look is CSS on it.
`data-input` says how it was last reached (`pointer` or `keyboard`).

## Behaviour

- **Pointer.** The button captures the pointer, so a drifting finger doesn't lose the hold; more than 40px away
  cancels, like dragging off a normal button. Primary button only; the first pointer owns the hold. Releasing at 99%
  cancels: there's no "close enough". Every press starts clean, even mid-slide.
- **Keyboard.** No hold from a keyboard (a timed motor task, WCAG 2.5): the first Enter or Space arms ("Press again
  to delete", the fill drains over 3s), the second confirms. Esc, Tab away or the 3s disarm. Holding Enter down
  can't arm and confirm in one go. The visible label follows the input: "Hold to delete" or "Press twice to delete".
- **Screen readers.** Silent while the fill runs; a polite live region next to the button announces arming, success
  and failure. The ring is icon-only but never nameless: its labels are in the button, visually hidden.
- **Reduced motion.** Progress is information, so it stays, in 4 steps instead of a glide. The slide back, the
  lift, the squeeze, the shake and the check's drawing go.
- **Edges.** A hidden tab, `disabled` turning on, or focus leaving mid-hold cancels. While confirming, the button is
  `aria-disabled` (it keeps focus). The long-press context menu, text selection and scrolling are off during a hold.

## Sizes and themes

Heights match the buttons a hold button stands beside, so it drops into a toolbar or a dialog footer: `size="sm"`
is the playground's `.btn` in height and type (32px, 13px); every bar is a pill, `md` is shadcn's default button, `lg` the
portfolio's large one. A ring is as tall as a bar of the same size, like an icon button beside a text button. In a
narrow column the bar shrinks and its label ends in "…". Add `className="w-full"` for a full-width footer button.

Both bodies behave the same: hover lifts 1px and fills the surface, a press sinks by the same scale, a hold tints
the surface red while the progress runs (the bar's fill from the left, the ring's arc from 12), the hairline turns
red on error, success turns neutral with a check.

By default (`theme="shadcn"`) every colour comes from your shadcn/ui project (`--foreground`, `--input`, `--accent`,
`--muted`, `--secondary`, `--destructive`, and `--primary` / `--primary-foreground` for `variant="primary"` and the
`tone="accent"` progress), so it matches your buttons, light and dark, with nothing to override. Without those
variables it falls back to shadcn's stock neutral theme. Check your `--destructive` on its 12% tint: shadcn's default
red is close to the 4.5:1 line.

`theme="portfolio"` is the playground's own look, which its demos use: its tokens (`--contrast`, `--bg-200`, `--line`,
`--secondary`, `--accent-fill`…) with the portfolio values as fallbacks, and its blue as the primary colour.
Override any `--hold-*` property on `[data-hold]` or an ancestor: `--hold-danger`, `--hold-fill`, `--hold-height`,
`--hold-radius`, `--hold-ring-width`, `--hold-icon-size`, `--hold-reduced-steps`…

## On touch screens

A finger covers a small ring, right where the arc runs. On `pointer: coarse` the ring's touch area grows to 44px
(invisibly), and while you hold, the ring grows into a halo (1.6×) past the fingertip, so the arc stays in sight.
With a mouse the halo is a nudge (1.2×): the cursor hides nothing, but a thin arc on 32px is still easy to miss.
The button keeps its size, so nothing around it moves.

## What it doesn't do

- It isn't undo. If the action can be undone, a plain button plus an Undo toast is kinder than any hold.
- It doesn't say *what* will be deleted: put that in the label or next to the button.
- No hold on Space from a keyboard, by design (see Keyboard).
- No progress value for screen readers (`role="progressbar"`): announcing a 1.5s fill is noise.
- Haptics and sound are left to you (onConfirm and data-state are the hooks for them).

## Files

`types.ts` (the API, with the state diagram) · `use-hold-to-confirm.ts` (the brain: no JSX, no styling) ·
`body.tsx` (what both bodies share: props, labels, check, live region) · `hold-to-confirm.tsx` (the bar) ·
`hold-ring.tsx` (the ring) · `labels.ts` (every string) · `hold-to-confirm.css` (tokens and every state) ·
`ROADMAP.md` (how it was built, pass by pass).
