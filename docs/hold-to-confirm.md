# Hold to confirm — architecture

One hook, two bodies: a bar that fills, and a ring that fills. Same brain.
(The spec as given. Passes and decided forks: `app/demos/hold-to-confirm/hold-to-confirm/ROADMAP.md`.)

---

## 1. What it is, and why it earns its place

A button you press and **hold** to confirm a destructive action, instead of a confirm dialog.

- A dialog interrupts, steals focus, and trains people to click "Yes" without reading.
- A hold cannot be done by accident. The cost is paid in time, in place, with the thing you are deleting still visible.
- It is one of the few interactions where **the delay is the feature**.

shadcn does not have it. Radix does not have it.

| Body | Shape | Use |
|---|---|---|
| `HoldToConfirm` | horizontal bar fill inside the button | delete, archive, send, publish |
| `HoldRing` | circular ring around an icon | biometric-style auth, lock screens |

The hook knows nothing about either. That separation is the whole argument for the piece.

---

## 2. Decisions to make before any code (the user's, not Claude Code's)

### Fork 1 — pointer leaves the button mid-hold
- **A. Cancel**: leaving the bounds aborts; matches a normal button (drag off to escape).
- **B. Continue**: pointer capture keeps the hold alive; forgives drifting fingers, but loses the escape hatch.
- Recommendation: **B with a cancel zone**: capture, but cancel if the pointer moves > ~40px away from the button.

### Fork 2 — the keyboard path
A hold is a timed motor task (WCAG 2.5.x).
- **A.** Space-hold, same as pointer: fails the people the guideline exists for.
- **B.** Space/Enter opens a confirm dialog: accessible, but a second component.
- **C.** Press once to arm, again to confirm: no timing, no dialog, a two-line branch.
- Recommendation: **C**. The visible label changes per input modality: `Hold to delete` vs `Press twice to delete`.

### Fork 3 — what drives the progress
- **A. CSS transition** + a `setTimeout` for completion: free, smooth, compositor; JS doesn't know the live value.
- **B. requestAnimationFrame**: you own the number, at the cost of a frame loop.
- Recommendation: **A**. Risks to name: **timer/transition drift** (blocked main thread: bar full, nothing happened;
  confirm on `transitionend` or the timer, whichever first, guarded to fire once) and **background tabs** (timers
  throttled, transitions not: pause or cancel on `document.hidden`; cancel is safer).

### Fork 4 — `prefers-reduced-motion`
Progress is information. A. discrete steps (4) · B. static + countdown text · C. opacity only. Recommendation: **A**.

### Fork 5 — does a screen reader hear the progress?
A. silent, announce the result · B. live `role="progressbar"` (hostile) · C. silent, announce arming and completion.
Recommendation: **C**.

### Fork 6 — the success state
Recommendation: yes, owned by the consumer (`state` exposed), with a default check for ~800ms.

### Fork 7 — cancel: animated or instant?
Recommendation: slide back, fast: ~a third of the fill duration, `ease-out`.

---

## 3. The state machine

```
          pointerdown / arm
  idle ──────────────────────▶ holding
    ▲                            │ │
    │       release early        │ │  duration elapsed
    │   ┌────────────────────────┘ │
    │   ▼                          ▼
    └ cancelling               confirming
    ▲                              │ onConfirm()
    │    ┌──── success ◀──── resolved
    │    └──────────────────────────┐
    └────────── error ◀──── rejected┘
```

Six states: `idle`, `holding`, `cancelling`, `confirming`, `success`, `error`, each a `data-state` value, so the
visual layer is CSS. A machine, not booleans: illegal combinations are unrepresentable.

---

## 4. Files

```
hold-to-confirm/
  index.ts                 public exports only
  types.ts                 the API as types, written first
  use-hold-to-confirm.ts   the brain — no JSX, no DOM assumptions
  hold-to-confirm.tsx      body 1: the bar
  hold-ring.tsx            body 2: the ring
  labels.ts                every user-facing string, overridable
  hold-to-confirm.css      tokens + state styles
```

Nothing imports from the playground. No literal colour, radius, duration or easing: every value is a token.

---

## 5. The hook (target API)

```ts
type HoldState = "idle" | "holding" | "cancelling" | "confirming" | "success" | "error";

type UseHoldToConfirm = {
  duration?: number;                       // ms
  onConfirm: () => void | Promise<void>;
  onCancel?: () => void;
  disabled?: boolean;
  keyboardMode?: "hold" | "double-press";  // fork 2
  cancelOnLeave?: number | false;          // fork 1, px threshold
  successDuration?: number;                // fork 6
};

type HoldApi = {
  state: HoldState;
  progress: number;   // 0 | 1 only — the target, not the live value
  getButtonProps: () => ButtonHTMLAttributes<HTMLButtonElement>;  // prop getter, merges consumer handlers
  cancel: () => void;
};
```

Refs: `timer` (completion timeout), `fired` (timer and transitionend can't both confirm), `startPoint` (leave
threshold), `armed` (keyboard double-press). All refs: none should render.

---

## 6. Edge cases

| Case | What has to happen |
|---|---|
| Release at 99% | cancel. No "close enough" |
| Tab hidden mid-hold | cancel |
| Unmount mid-hold | clear the timer |
| `disabled` flips true mid-hold | cancel immediately |
| Second pointer touches down | ignore; the first pointer owns the hold |
| `onConfirm` takes 3s | `confirming`, button disabled, spinner or held fill |
| `onConfirm` rejects | `error`, message, back to idle. Never swallow |
| Context menu during touch-hold | `touch-action: none`, `user-select: none` |
| `duration={0}` | behaves like a normal button |
| Press, release, press rapidly | each press starts clean |
| Long label | the fill is a background layer, not a width: no reflow |
| Focus moves away while holding | cancel |

Worth writing up: timer/transition drift, background tab, the keyboard path.

---

## 7. Tokens

```
--hold-duration           1500ms
--hold-cancel-duration    400ms     slide back on release
--hold-success-duration   800ms
--hold-ease-fill          linear    the bar is a clock: easing lies about time
--hold-ease-cancel        ease-out
--hold-fill / --hold-fill-danger
--hold-ring-width
--hold-reduced-steps      4
```

---

## 8. The ring body

SVG circle, `stroke-dasharray` = circumference (computed from the radius), `stroke-dashoffset` from circumference to 0.
Icon inside. Reduced motion: 4 arc segments. Visibly a different component, the same logic.

---

## 9. Docs

Both bodies side by side; a `--hold-duration` slider; the state diagram; a reduced-motion toggle; a keyboard-only
section; an honest "what this does not do".

---

## 10. Build order

types → state diagram → hook (pointer only) → bar body → cancel + slide back → async → keyboard → edge cases →
ring → reduced motion → docs → tokens audit.
