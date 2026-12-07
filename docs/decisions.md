# Notification center: decisions

Build log for `app/demos/notification-center/`. For each decision: what the options were, what was picked, what
was rejected and why, and what broke. Newest last.

## Starting point (2026-11-29)
- Tokens already in the repo (`app/design-system/tokens.css`, copied from work.achrafgarai.com): colour roles in light
  and dark, system sans type scale, radii, `--shadow-soft`, and three easings (`--ease-out`, `--ease-spring`, `--ease-snap`).
- Missing on the portfolio itself: duration tokens (80–500ms values are literals), a stagger token (70ms literal) and
  spring tokens. `--ease-out` is `cubic-bezier(.4,0,.2,1)`, which is actually an ease-in-out curve.
- shadcn: `Button`, radix `Slot` (for `asChild`) and `cn`, vendored into the component folder. Everything else
  (stack, expansion, swipe, timers, live region, `notify()`, headless hook) is built: shadcn has no notification
  surface and Sonner owns toasts.

## 1. How the stack feels
- **Options:** calm (critically damped, no overshoot, macOS) or springy (the portfolio's overshoot, `--ease-snap`).
- **Picked:** springy, portfolio.
- **Rejected:** calm. The component should feel like the portfolio, not like a macOS clone.
- **Consequence:** entering, reflow and expansion settle with overshoot. Overshoot must never move content the pointer
  is on top of by more than a few pixels, and reduced motion drops it entirely.
- **Broke:** nothing yet.

## 2. How springs are written
- **Options:** CSS `linear()` curves generated from stiffness/damping; the portfolio's cubic-bezier overshoot; Motion's
  JS springs.
- **Picked:** `linear()` springs. Each spring token is a `linear()` curve plus its settle duration.
- **Rejected:** cubic-bezier (can overshoot only once, with no settle); Motion (adds a runtime dependency to the package
  and moves motion out of CSS tokens).
- **Trade-off:** a CSS transition retargets mid-flight but does not carry velocity, so an interrupted spring restarts
  from rest at its current position. Tuning a spring means regenerating the curve (`springs.ts` script).

## 3. Where the tokens live
- **Options:** a `tokens.css` in the component folder, scoped to the component root; tokens on the playground's demo container.
- **Picked:** component `tokens.css`, scoped to `[data-nc]` (the brief's "global.css", moved for the repo's no-`:root` rule).
- **Rejected:** demo container: the extracted package would ship with no defaults.
- **Consequence:** the docs theme switcher swaps this one block; the component never reads playground tokens.

## 4. How durations are named
- **Options:** scale + semantic aliases; scale only; semantic only.
- **Picked:** both layers: a scale (`--nc-duration-instant/fast/base/slow`, `--nc-stagger`) and the semantic aliases
  the component actually reads (`--nc-enter`, `--nc-exit`, `--nc-expand`, `--nc-press`…).
- **Rejected:** scale only (theming one motion would move a shared step); semantic only (no shared rhythm).

## 5. Ease-out for entering
- **Options:** a true ease-out for the component; reuse the portfolio's `cubic-bezier(.4,0,.2,1)`.
- **Picked:** `--nc-ease-out: cubic-bezier(0, 0, 0.2, 1)`. The shell's token is left alone.
- **Rejected:** the portfolio curve: it starts slowly, which reads as lag on things that respond to the user.

## 6. Layer 1 values (awaiting sign-off)
- **Built:** `notification-center/tokens.css`: colour, type, space, radius, pile, motion scale, easings, three
  `linear()` springs (snappy ζ 0.72, bouncy ζ 0.56, smooth ζ 0.87) and the semantic motion aliases; a reduced-motion
  block (fades stay, travel and overshoot go); shadcn `Button` re-pointed at the tokens.
- **Spring durations exceed 300ms** (390–560ms) because that is the settle time: the visible move is ~90% done by
  ~150–200ms; the rest is a small overshoot tail.
- **Proposed, not chosen by you yet:** the two extra themes for the switcher (`calm`: translucent and rounder, with no
  overshoot; `terminal`: sharp and monospaced, with stepped motion), the dismiss-all stagger at 40ms (not the
  portfolio's 70ms), keyboard motion at 0.7×, and `--nc-danger` darkened from the site's `#ef4444` (3.8:1, fails AA)
  to `#c62828` (5.6:1).

## 7. Concept change: a bell, not a corner stack
- **Your direction:** the demo shows only a ghost bell button with a badge, centred. Opening it shows the notifications
  under it (with a sonar effect) as an Apple-like list of cards. Cards have a normal and an expanded form (more
  details, actions), an avatar, a quick action on the side, dismiss one, dismiss all. The token specimen is not the demo.
- **Surface. Picked:** anchored, non-modal popover (Esc and outside click close it, focus returns to the bell, no trap).
  **Rejected:** an overlay with a backdrop: it behaves like a modal (focus trap, inert page), against "not a dialog".
- **Sonar. Picked:** both: a ring pulses from the bell and the cards ripple out under it (`--nc-cascade-stagger`) on open;
  the badge pings when something arrives while closed. **Rejected:** open only; arrival only.
- **Quick action. Picked:** the collapsed card shows avatar, title and one line; the side quick action and the dismiss X
  appear on hover/focus and always on touch. Expanded shows details + an action row. **Rejected:** always visible (busier).
- **Scope. Picked:** panel only. Notifications persist in the panel; `notify()` adds one and bumps the badge.
  **Rejected:** panel + corner banners (too close to Sonner's toasts).
- **Dropped from the brief because of this:** the corner stack, the collapsed pile with offset/scale (items 7–9),
  auto-dismiss timers and pausing (items 16–18). Swipe-to-dismiss stays, inside the list.
- **Tokens changed:** pile tokens removed; added panel, badge, sonar (700ms: long travel, ambient), cascade stagger,
  trigger and avatar sizes. Reduced motion: the sonar fades in place, no cascade.

## 8. API signed off
- `api.d.ts` signed off as drafted, including its two recommended defaults: `expandMode: "single"` (opening one card
  collapses the last; brief item 4) and `markReadOnOpen: true` (opening the panel clears the badge; cards keep their
  unread dot until the panel closes).

## 9. Panel primitive
- **Picked:** Radix Popover (shadcn's Popover), non-modal, `role` overridden from "dialog" to "region", rendered
  inline (no portal) so it stays inside the token scope and the demo container.
- **Rejected:** native `popover` + CSS anchor positioning (anchor positioning isn't in every browser; we'd write focus
  return ourselves); hand-rolled (rewrites what shadcn exists to save).
- **Cost:** floating-ui (~10 kB) in the package. Radix's exit uses keyframes (not retargetable), so we mount/unmount
  ourselves (`forceMount`) and close with a transition: reopening mid-close reverses instead of restarting.

## 10. Focus when the panel opens
- **Picked:** focus moves to the panel itself (`tabIndex=-1`, labelled "Notifications, n"); Tab reaches the cards;
  Esc returns to the bell. Outside click closes without stealing focus back.
- **Rejected:** focus stays on the bell (disclosure pattern): needs the panel right after the bell in the DOM.

## 11. Live region
- **Picked:** one hidden `aria-live="polite"` region on the root: "New from <source>: <title>". Details are never in
  it, so expanding never announces. The bell's accessible name carries the unread count.
- **Rejected:** `role="log"` on the list: the list only exists while the panel is open, so arrivals while closed
  (the usual case) would be silent.

## 12. Keyboard
- **Picked:** roving tabindex on each card's toggle: Tab enters the list once, ↑/↓/Home/End move between cards,
  Tab goes into that card's quick action, dismiss and actions; Enter/Space expands; Delete/Backspace dismisses;
  Esc collapses an expanded card before it closes the panel.
- **Rejected:** Tab through everything (20 cards × 3 controls = 60 Tabs to get past the list).

## 13. Batch 1: bell, badge, panel, cards (what it forced)
- **Panel presence:** Radix closes with keyframes, which restart if you reopen mid-close. The panel now stays mounted
  until its close transition's `getAnimations()` settle, so reopening reverses it smoothly.
- **Focus on close:** the bell is a Radix `Anchor`, not `Trigger` (our hook owns the toggle), so Radix's own focus
  return never ran. Esc now returns focus to the bell explicitly. **Broke:** the outside-click flag was only reset by
  Radix opening the panel, never by our bell, so after one outside click Esc stopped returning focus. Fixed by resetting it in `setOpen(true)`.
- **Side controls:** first built as a third grid column, which squeezed titles even while the buttons were invisible.
  Now they float over the card's top-right corner (covering the time) when revealed. On touch they're always shown.
- **Whole card is clickable:** the toggle's `::after` stretches over the card; the side controls and expanded content
  sit above it, so actions never toggle the card (brief item 21).
- **Not done here (later batches):** height animation on expand (shows instantly, fades in), reflow on dismiss (cards
  jump), dismiss-all stagger, swipe, `onDismiss` after the exit, the 20-at-once and narrow-screen edges.
- **Recommended but not chosen yet:** focus after a dismiss goes to the next card, else the previous one, else the
  panel (the earlier fork C). It's implemented that way and is easy to change.

## 14. One theme, quieter surface
- **Themes. Picked:** portfolio only. Calm and terminal are removed, and so is the theme switcher; "Send notification"
  stays. **Rejected:** Calm (it would also have undone §1, springy). **Conflicts with the brief:** "a theme switcher
  that swaps only the token block". Theming is still a single token block, documented as "override these properties".
- **Radii. Picked:** one concentric scale: panel 20 → cards 12 (`panel radius − panel padding`, so the gaps stay even) →
  8 for everything inside a card (actions, side controls, avatar). **Broke:** cards at 14 inside a 20 panel with 8
  padding looked mismatched, worst at the top corners.
- **Shadows. Picked:** only the panel has one, and it's tighter (the playground's soft-shadow values). Cards have none
  (`--nc-card-shadow: none`); the bar around "Send notification" is gone. **Rejected:** a card shadow inside a
  shadowed panel (a double edge, distracting).
- **Header:** "Notifications" and "Clear all" are padded to line up with the card content; Clear all keeps a bigger
  hit area through a negative margin.

## 15. Avatars
- **Picked:** DiceBear, bundled (`@dicebear/core` + `adventurer` for people, `glass` for apps), generated in the
  browser from the name: offline, deterministic, demo-only (the component just takes `avatar.src`).
- **Rejected:** the DiceBear HTTP API (sends every name to a third party, breaks offline); colour + initials (no faces).
- **Broke:** `@dicebear/core` installs at v11 but the style packages are v9 (namespace exports, `import * as`), so
  core is pinned to ^9 to match.

## 16. Subtler sonar, flat cards, corner dismiss
- **Sonar ~25% subtler:** the ring travels to 2.2× the bell (was 2.6×), starts at 75% opacity, ring colour 26% (was
  35%); the cards come out of the bell from 1.125rem (was 1.5rem) with a 24ms stagger (was 30ms). The badge ping uses
  the same tokens.
- **Flat cards:** cards have no fill and no border at rest; a fill + hairline appear on hover, and stay while a card
  is expanded so the open card reads as one unit. The panel became white so the time (meta grey) stays AA on it
  (`#707070` on the old `#f2f2f2` panel was 4.4:1).
- **Dismiss X → the card's top-right corner:** a small round button on the card edge, shown on hover/focus.
  **Broke:** in the side group it covered the expand chevron and cut the time off. The quick action now sits left of
  the chevron, and the time fades out while it's shown.
- **Open:** where the quick action finally lives ("we'll see").

## 17. Corner controls, title weight, softer borders
- **Chevron vs quick action.** Options: one aligned group that replaces the time on hover; the chevron at the end of
  the description; no chevron at all. **Picked (my recommendation; you moved on without choosing):** one group,
  [quick action][chevron], in identical boxes centred on the title's first line. At rest only the time shows; on
  hover/focus, or while expanded, the time fades out and the group appears. The chevron is a hint
  (`pointer-events: none`), so clicking it still hits the card's toggle. **Broke before:** the quick action and the
  chevron sat in two different positioning systems (an absolute group and a grid column), so their baselines didn't
  line up and they overlapped the time.
- **Card title:** weight 500 (was 550). Hierarchy comes from colour (`--nc-title` vs `--nc-fg`), as on the portfolio.
- **Borders:** hairlines are softer: light 9% / 15% (was 12% / 20%), dark 16% / 26% (was the portfolio's 40% / 60%,
  loud on cards and the panel edge).

## 18. Which way the panel opens
- **Your question:** should the panel open down always, or to wherever there's room? You left it to me.
- **Picked:** down by default, flipping up when there isn't room below (Radix collision handling, `side="bottom"` +
  `avoidCollisions`); `side="top"` is there for a bell at the bottom of a screen. It grows from the edge nearest the
  bell (Radix's transform origin), the gap stays `--nc-panel-offset` on either side, and the cards always come out of
  the bell: from above when it opens down, from below and in reverse order when it opens up.
- **Rejected:** always down (clips at the bottom of the screen); always up (a top-right bell is the common case).
- **Broke:** the flip happens a frame after mount (Radix measures first, places "bottom", then flips), but the cards'
  entry style was already fixed by then, so they still came from above. The cascade now waits for Radix's `onPlaced`
  (`data-placed` on the panel), with a 150ms fallback because `onPlaced` isn't in Popover's public types.

## 19. Accessibility review fixes
Review method: the accessibility tree, measured contrast and target sizes, real-key keyboard runs, touch emulation.
Not yet: VoiceOver audio, Windows high-contrast, 200% zoom.
- **Dead button → article.** A card with nothing to expand was a `<button>` that did nothing. **Options:** a focusable
  `role="article"` (keeps the roving arrows) or the ARIA feed pattern (Page Up/Down, a different keyboard model).
  **Picked (my call, you said "fix all"):** the article. Still a roving stop, still Delete-able, no fake button.
- **Truncated text is always reachable.** A card expands if its title or description is cut off by the clamp, even
  with no details/actions (measured with a ResizeObserver while collapsed). The API doc for `details` says so.
- **Names.** The toggle's name is the title (`aria-labelledby`); unread, description and time are its description
  (`aria-describedby`), and only ids that exist are referenced. **Broke:** `<Description asChild><span /></Description>`
  rendered an empty shell for cards with no description, which was then referenced; it now renders nothing.
- **Unread is announced** ("Unread" in the description), not only shown as a dot.
- **Keyboard discoverability.** The panel's description explains the arrows and Delete; each card declares
  `aria-keyshortcuts="Delete"`.
- **Clear all moved to a footer after the list** (`empty:hidden` when there's nothing to clear). **Options:** move it,
  or keep it at the top with an undo. **Picked (my call):** move it: it's no longer the first thing Enter can hit, and the
  DOM order matches the visual order. It announces "All notifications cleared".
- **Bursts:** several arrivals at once announce "n new notifications" instead of only the first.
- **Tab order = visual order:** card → quick action → X (top right) → expanded actions.
- **Group label:** "Actions for <title>".
- **X hit area:** the circle stays 20px; an invisible `::before` makes the target 24px (`--nc-min-target`, WCAG 2.5.8).
- **Touch:** the X and chevron always show; the time keeps room for the chevron; the quick action appears in the
  expanded card. Nothing overlaps (it did before: the controls covered the time).
- **New labels (additive API change):** `announceMany`, `cleared`, `unread`, `actions`, `keyboardHint`.
- **Not fixed, on purpose (your call: no colour changes):** dark `--nc-meta` on a hovered card is 4.36:1 (AA needs 4.5).

## 20. Smoother opening, expansion and hover
- **Expansion (brief items 1–3). Options:** grid rows 0fr→1fr; measure + height in px; FLIP transforms.
  **Picked:** grid rows. The details row animates 0fr↔1fr, which resolves to the content's own height: no measuring,
  a plain CSS transition, so it reverses mid-flight. An inner box clips the content (revealed, never squashed).
  **Rejected:** measuring (JS, re-measure if content changes); FLIP (counter-scaling, fiddly reversal).
- **Collapse presence:** the region stays mounted until its transitions settle (`getAnimations({ subtree: true })`),
  like the panel. **Broke:** the clipping box carried the padding, so it couldn't shrink below 12px and snapped at
  the end of a collapse. Padding moved to a child (`expanded-content`).
- **Cut-off text opens with the same spring.** The ellipsis clamp only applies at rest (`data-clamped`); while
  opening/closing, `max-block-size` animates between the clamped size and the measured full height (`--nc-full`).
  **Broke:** without it, removing the clamp added lines in one frame (a 72→120px jump before the spring started).
- **Keyboard is faster:** expand/collapse started with Enter/Space (a click with `detail === 0`) runs at
  `--nc-keyboard-speed` (0.7×): 336ms instead of 480ms.
- **Opening:** the panel now uses the smooth spring (ζ 0.87) with a 220ms fade, and cards use the snappy spring
  (3.7% overshoot) instead of bouncy (11.5%), which read as jitter in a list. Still springy (§1), just calmer.
- **Hover:** card fill, border, the time and the corner controls use `--nc-hover-duration` (220ms, ease-out)
  instead of the 150ms fade, so sweeping across cards feels continuous.
- **Measured** (frame-sampled card height in px): open 72→92→142→194→214→219; collapse 219→168→106→80→72, no snap;
  a reversal mid-collapse turns around without a jump.

## 21. External code review: fixes
A review of `hooks.ts` raised nine findings; all were checked against the code and confirmed except the questions
it couldn't answer (all fine: `mergeProps` composes handlers/className/style/refs, `getSnapshot` is referentially
stable, `interactedOutside` is set by the panel's `onInteractOutside`, Escape is wired and only `preventDefault`s when
it collapses).
- **Arrow entry (bug).** Focus lands on the panel when it opens, but only cards handled arrows, so ArrowDown did
  nothing. The panel now handles ArrowDown/Home → first card, ArrowUp/End → last (composite-widget entry).
- **List ends. Options:** wrap; stop at the ends. **Picked:** wrap. **Rejected:** stop. **Broke:** the old
  clamp refocused the same card and swallowed the key.
- **Scroll on focus:** `focus({ preventScroll })` + `scrollIntoView({ block: "nearest" })`, instant under reduced
  motion: never re-centres the stack on every key.
- **Controlled `expanded` (bug).** Escape, dismiss, dismiss-all and single mode wrote internal state directly, so a
  consumer controlling `expanded` saw Escape do nothing and never got `onExpandedChange`. Every path now goes through
  one `requestExpanded`, which always notifies and only writes internal state for uncontrolled items (items register
  their mode on render).
- **Card role. Options:** article + disclosure button; always a button. **Picked:** every card is a focusable
  `role="article"` (`NotificationSummary`, the arrow stop, named by its title) with a real chevron button
  (`NotificationToggle`, `aria-expanded`) when there's something to expand. **Rejected:** always a button (promises an
  action on cards that have none). **Broke before:** a resize that cut a title flipped the card from article to
  button mid-session. Now a measurement only decides whether the chevron exists, never the role. API: `Summary` added,
  `Toggle` is now the chevron.
- **Backspace in fields (bug-in-waiting):** card keys ignore events from inside the card and from editable targets;
  `aria-keyshortcuts="Delete Backspace"` (it advertised one of two keys). Kept on each card: it's the element that
  responds.
- **Two centers on one store (bug):** `handle.expand()` used a single handler slot (last writer wins, unmount unset
  it). Now a subscriber set. The default store is documented as global.
- **describedby from data, not the DOM:** the no-deps layout effect (a DOM query per card per render) is gone.
- **defaultExpanded** applies once; in single mode the first card in list order wins.
- **Escape** collapses the focused card first, then the first open one. **Roving stop** goes to the dismissed card's
  neighbour, not the top. **Announcer:** arrivals inside the 50ms window are coalesced instead of dropped.
- **SSR:** an explicit empty server snapshot.
- **v1 scope. Options:** swipe yes / timers no; neither; both. **Picked:** swipe yes (next batch), timers no: this is
  a persistent center; auto-dismiss is toast behaviour (Sonner). Goes on the "what it does not do" page.
- **Tests. Options:** Playwright; Vitest + Testing Library. **Picked:** Playwright (`e2e/notification-center.spec.ts`,
  no new dependencies, real focus and transitions): arrow entry, wrap + Home/End, stable roles, Delete → neighbour,
  Escape collapse-then-close → bell, Clear all. **Broke (found by the tests):** in a 720px window the demo's
  full-width bottom bar sat over the panel and swallowed clicks on Clear all; the bar now only takes clicks on its
  button and the bell's layer sits above it.
- **Not covered yet:** a controlled-`expanded` test (needs a docs example), Backspace inside a field (no field yet).
- **Packaging (reviewer's list, later):** shadcn registry item, lucide icons instead of ours, docs page.

## 22. Swipe to dismiss, and how every dismiss exits
- **Release. Options:** projected distance; distance OR velocity (Sonner-style). **Picked:** projected distance:
  `offset + velocity × 99ms` (a per-ms deceleration of 0.99, UIScrollView-style), dismiss past 50% of the card's
  width. One rule: a slow long drag and a short fast flick both resolve the way they feel. **Rejected:** two
  thresholds that disagree in between.
- **Gesture:** nothing happens until 6px of movement; then the axis locks. Vertical first → it's a scroll (the
  card has `touch-action: pan-y`). Horizontal → pointer capture (the drag survives leaving the card), the card follows
  1:1 with no transition, and the release isn't treated as a click. Velocity is measured over the last 100ms.
  Buttons, links and fields never start a swipe (brief 21).
- **Rubber band** against the allowed direction: `d·L·0.55 / (L + 0.55·d)` with L = 10% of the width (180px of
  travel → under 36px). Snapping back uses the card's translate transition (snappy spring).
- **Exit. Options:** slide out, then close; simultaneous. **Picked:** two phases for every dismiss (swipe, X,
  Delete, quick action, Clear all): (1) leave: a swipe keeps its release speed (duration clamped between the fast and
  exit tokens); otherwise fade and drift `--nc-enter-distance` in the swipe direction; (2) close: the height
  (pinned, then 0), padding, border and the list gap close on the reflow spring, so the cards below glide up. Only
  then does it leave the store and `onDismiss` fire (as the API promised). **Rejected:** simultaneous (the next card
  slides under the pointer while the gesture is still settling).
- **Clear all** staggers by list order (`--nc-stagger`, 40ms; 0 under reduced motion).
- **Focus** moves to the neighbour the moment a dismiss starts, never left on a card that's leaving.
- **Cascade delay** now only applies during the opening (`data-entered` on the panel once its animations finish);
  before, a snap-back on the 4th card waited 72ms.
- **Measured** (headless Chromium, X on the 2nd card): opacity 1→0 by ~200ms; height 72→0 from ~220 to ~610ms; the
  next card glides 494→414px with a 2–3px spring settle; removed from the DOM by ~800ms.
- **Broke:** in dev, StrictMode's mount → unmount → mount left the "still mounted" flag false, so a swiped card froze
  after leaving. The flag is now set on every mount.
- **Behaviour constants** (slop, deceleration, 50%, rubber band, velocity window) live in `hooks.ts`, not tokens:
  they're about input, not style.
- **Not built, on purpose:** auto-dismiss timers (§21: this is a persistent center).
- **Tests** (`e2e/notification-center.spec.ts`, 12 now): slow short drag springs back; far drag dismisses and the
  next card moves up; a short fast flick dismisses (projection); the wrong way rubber-bands under 40px; a vertical
  drag doesn't swipe; the X exits then removes.

## 23. One motion vocabulary; a natural swipe; a readable structure
- **Your note:** the swipe felt robotic, and motion should feel uniform across the demo.
- **Why it felt robotic (measured):** a swiped card stopped dead on release, then started again: CSS springs always
  start from rest, so the finger's speed was thrown away. The leave was also an ease-out while everything else was a
  spring, and the gap waited for the leave to finish (stop, then start).
- **Motion roles. Picked:** three roles, and every animation uses one: **move** (snappy spring: cards entering,
  springing back, drifting out), **size** (smooth spring: panel opening and closing, expand/collapse, a gap closing),
  **fade** (220ms ease-out: opacity, hover, corner controls). The old per-animation tokens are now aliases of a
  role. **Rejected:** keeping per-animation curves (how the mismatch happened). The bouncy spring is gone. The panel
  now closes with the same roles it opens with.
- **Velocity-matched release (`lib/motion.ts`).** After a swipe, the leave (or the spring back) uses a cubic-bezier
  whose starting slope equals the release velocity, then eases to rest. A release at rest falls back to the move
  spring. This is the one computed curve, because CSS can't give a transition a starting velocity. **Rejected:** a
  JS spring library (a dependency, and motion leaving the tokens).
- **Overlap:** the gap starts closing 45% into the leave (`--nc-exit-overlap`), so the exit reads as one motion.
- **While dragging** the card fades up to 35% over a full-width drag, so the release has somewhere to go.
- **Measured** (headless Chromium, a ~0.5px/ms drag): the frames right after release move 9, 11, 13, 15px (no stop),
  then decelerate smoothly; the gap starts closing at ~45% and the height reaches ~0 by ~680ms.
- **Structure. Your ask:** make the code more readable for developers who'll use it. **Picked:** the 800-line
  `hooks.ts` and `components.tsx` are split by concern: `hooks/` (one file per behaviour: expansion, roving focus,
  dismissal, announcer, presence, line clamp, swipe, exit, plus the two composing hooks), `components/` (center
  parts, card parts, the default card), `lib/` (merge-props, motion, DOM helpers), `labels.ts`, `context.ts`, and a
  `README.md` (quick start, composing a card, the styling contract, motion roles, behaviour, what it doesn't do, a
  file map). Presence (the panel, the expanded region) is now one shared hook instead of two copies. No behaviour
  change: the 12 e2e tests pass unchanged.

## 24. Testing: Vitest everywhere (replaces Playwright, project-wide)
- **Your ask:** one test runner for the whole project: Vitest, not Playwright.
- **Options:** Vitest browser mode (real Chromium); Vitest + jsdom. **Picked:** browser mode. Same runner and API as
  the unit tests, but focus, Radix, CSS transitions and pointer gestures are real. **Rejected:** jsdom (no layout, no
  transitions, no real pointer events: swipe, presence, focus scrolling, line clamp and the shell's layout checks
  couldn't be tested honestly). **Note:** browser mode drives Chromium through `@vitest/browser-playwright`, so
  Playwright stays as the *driver* package, but every spec, the config and `pnpm test` are Vitest.
- **Setup** (`vitest.config.ts`): two projects. `unit` (Node, `tests/unit`) and `browser` (Chromium,
  `tests/browser`). The app's real routes are rendered in memory with React Router's routes stub (`tests/browser/app.tsx`):
  `visit(url)` runs the same pre-paint code as the site (now shared in `app/lib/pre-paint.ts`, inlined into
  `<head>` by `root.tsx`), `reload()` re-mounts with storage kept, `url.current` is the router location. Custom
  commands (`tests/browser/commands.ts`) cover stepped pointer drags (swipe, middle-button canvas pan) and
  `prefers-color-scheme`; `fetch` is spied to mock `/api/theme`.
- **Ported:** all 29 tests (11 shell, 6 Mood → UI, 12 notification center); 348 in total with the unit tests.
- **Broke, and how it was fixed:**
  - Vite discovered the demos' dependencies only when a demo lazy-loaded, re-optimised them and reloaded the page,
    which dropped the browser connection: the browser project now pre-scans `app/**/*.tsx` (`optimizeDeps.entries`).
  - Headless Chromium crashed running a View Transition inside the test iframe: the test setup removes
    `document.startViewTransition`, so React Router does a plain navigation (as in browsers without the API).
  - Playwright treats "not found" as hidden; Vitest's role queries can't see hidden elements at all, so
    `.not.toBeVisible()` failed on aria-hidden/display:none elements: an `expectHidden` helper accepts both.
  - Name matching is exact in Vitest (substring in Playwright): "Projects" → `/^Projects/`.
  - `import.meta.env.DEV` (Mood → UI's dev-only unlimited AI tries) isn't replaced by `define` in Vite's dev
    server: the setup sets it with `vi.stubEnv("DEV", false)` before any demo loads, so tests see production
    behaviour like the old preview-build tests did.
  - A `.d.ts` next to a same-named `.ts` is ignored by TypeScript: the command types are `browser-commands.d.ts`.
- **Changed elsewhere:** `test:e2e` → `test:unit` / `test:browser`; CI installs Chromium before `pnpm check`;
  CLAUDE.md and README updated; `.gitignore` gains `.vitest`. `pnpm check` now includes the browser tests
  (about a minute longer).
- **Deleted (your OK):** `e2e/smoke.spec.ts` and `playwright.config.ts` (both ported; they imported
  `@playwright/test`, which is gone). Sections §21–22 mention "Playwright e2e"; those tests now
  live in `tests/browser/notification-center.test.tsx`.

## 25. Full audit: fixes
A second external review read every file. Verdict: no architectural problems; eleven defects, two user-visible,
plus packaging. (It said there were no tests: they live in `tests/browser/`, outside the folder it read.)
- **Relative time froze (user-visible).** "2 minutes ago" was computed once per render and nothing re-rendered.
  Now one shared clock (`hooks/use-now.ts`): a 30s interval that only runs while something subscribes (the open
  panel), plus a refresh on `visibilitychange` (background tabs throttle timers). Not an interval per card.
- **A programmatic dismiss mid-swipe (user-visible).** `useSwipe` only checked `disabled` on pointerdown, so pointer
  moves kept writing translate/opacity over the exit, and the release could spring the card back from its exit.
  Now the gesture is dropped (capture released) the moment the card starts dismissing; moves and release bail.
- **The swipe release swallowing the click** used a `setTimeout(0)` flag, which depends on pointerup and click
  landing in one task (not guaranteed, e.g. iOS Safari). Now a one-shot capture-phase click listener on the card
  swallows the next click whenever it arrives, cleared on the next pointerdown if no click comes.
- **Escape picked the wrong card for `asChild` cards:** one side matched `[data-nc-part='notification']`, the other
  `closest("li")`. Both use the part attribute now.
- **The badge mutated the getter's output** to drop `data-pinging`: `ping` is now an option of `getBadgeProps`.
- **`getComputedStyle` during render** for the collision padding (and 0 on the first render): now read in a layout
  effect when the panel mounts.
- **`labels.collapse` was dead.** **Options:** delete it; swap the chevron's name when expanded. **Picked:** delete
  (API change). One stable name plus `aria-expanded` is the ARIA disclosure pattern; swapping the name too
  announces the state twice. **Rejected:** swapping.
- **Two effects without dependency arrays** now say so on purpose (the control registry must hold this render's
  values; `defaultExpanded` is guarded by a ref and is spent even when single mode blocks it).
- **`offsetWidth` on every pointer move:** read once when the swipe starts.
- **`center.internal` spread three hooks' results:** now namespaced (`expansion`, `roving`, `dismissal`), so a key
  added to two hooks can't silently shadow.
- **Dangling ARIA references:** deriving `aria-labelledby`/`describedby` from data (§21) moved the failure: a
  custom card without `<NotificationTitle>` gets no accessible name, silently. A development-only check now warns
  and names the missing part.
- **Forced colours (Windows High Contrast):** cards get a real border, the unread dot uses `Highlight`
  (`forced-color-adjust: none`), the badge and revealed controls get borders, focus rings use `Highlight`. System
  colour keywords are the only literal colours in the stylesheet: they're the OS's semantic palette.
- **Empty state is a `role="status"`:** removing the last card one by one is now announced, not only Clear all.
- **`role="article"` + arrows (recorded, not changed).** **Considered:** `listbox`/`option` and `grid`/`row`.
  **Rejected:** both carry selection (and, for grid, cell-navigation) semantics this has no concept of; screen
  readers would announce "not selected" on every card. An `article` per item inside a real `<ul>` (the role is on an
  inner div, so list semantics survive) is what feed interfaces ship. Unusual against the APG, on purpose.
- **`aria-keyshortcuts` per card. Options:** keep on each card; rely on the panel hint. **Picked:** keep: it
  belongs on the element that responds, and screen readers read it only when that card is focused.
- **Docs:** the README now explains the empty server render (by design) and why the spec is a separate `api.d.ts`.
- **Tests added** (`tests/browser/notification-center-api.test.tsx`, the component used directly with its own
  store): a controlled card hears `onExpandedChange` from Escape and from a single-mode collapse; Backspace in a
  field inside a card doesn't dismiss; a swipe that springs back doesn't expand; a programmatic dismiss mid-swipe
  wins; relative time moves on (fake clock); the empty state is announced; the dev warning names a missing part.
- **Packaging. Options:** now; its own batch. **Picked:** its own batch: `registry.json`, the consumer's shadcn
  Button instead of the vendored one, lucide icons. Un-vendoring the Button conflicts with the playground's "a demo
  imports only its own folder" rule, so it needs a small design first.

## 26. Sharing: a shadcn registry on the site (no npm)
- **Your ask:** an easy way for others to get the component, the shadcn way, with nothing to manage (no npm).
- **Picked:** a static shadcn registry. `scripts/build-registry.mjs` runs at the start of every `pnpm build`, walks
  the component folder (new files are included automatically) and writes `public/r/notification-center.json` and
  `public/r/registry.json`; the site serves them on every deploy. Install:
  `npx shadcn@latest add https://<site>/r/notification-center.json`. The demo has a "Copy install command" button
  (built from the page's origin, so it's right on any domain). `public/r` is generated, so it's git-ignored.
- **Rejected:** an npm package (a release process to manage); the `shadcn build` CLI as a dependency (our script is
  ~60 lines, and lists the files itself, so the file list can't go stale).
- **The Button ships inside** (`ui/button.tsx`) rather than as a `registryDependencies: ["button"]`: the install is
  self-contained and can't clash with the consumer's own button. Lucide icons can wait for the same reason.
- **Verified** by installing with the real shadcn CLI into a fresh Vite-style project with a `src/` folder: files
  land in `src/components/notification-center/` with the structure intact, the four dependencies are added to
  `package.json`, and the installed code typechecks (strict TS) in a usage file that imports the CSS and calls
  `notify()`.
- **Broke:** the shadcn CLI strips every comment at the top of an installed file, which deleted each file's header
  (the swipe state diagram, the tokens file's rules, the API spec's preamble). A one-line sacrificial comment didn't
  help (it strips all leading comments). In the published copy only, the header now moves just below the imports
  (or below a `@charset` rule in CSS), where it survives; the source files are unchanged. Also: Biome linted the
  generated JSON (now excluded), and the API spec's header still said "no implementation yet" (fixed).

## 27. Simplify: looks go to CSS, React state only for what exists or how it behaves

- **Rule:** if something only changes how it looks, it belongs in CSS. Removed three `useState`s and their handlers
  from the card hook (`hovered`, `focusWithin`, `input`) and the `data-visible` / `data-input` attributes.
  - Corner controls: `:focus-within`, plus `:hover` inside `@media (hover: hover)` so a tap can't leave them stuck.
  - Keyboard-speed expand (`--nc-keyboard-speed`, §20): **dropped**. In CSS (`:has(:focus-visible)`) it had an
    edge case (arrow to a card, then click that same card: still keyboard speed), and one expand speed is simpler
    and more uniform. Expand/collapse now always uses `--nc-expand-duration`.
  - Smooth scroll: `scroll-behavior: smooth` on the panel under `prefers-reduced-motion: no-preference`; JS calls
    `scrollIntoView({ block: "nearest" })` with no `matchMedia`.
- **Title and Description render a `<span>`**, so the default card no longer needs `<Title asChild><span /></Title>`,
  and the `fill()` helper and the "empty shell" check are gone. Public change: `asChild` with an empty child now
  renders it empty (the data isn't injected); pass no `asChild` to get the data.
- **`Part` props type** shared from `api.d.ts` (`PartProps`) instead of declared twice.
- **Kept, on purpose:** the exit's JS height pin. The grid `0fr ↔ 1fr` trick needs the card to be a single grid row
  (or an extra wrapper). The default card is one row, but custom cards (Summary + Expanded as direct children) are
  several, so the trick would stop closing them. `interpolate-size` would do it but is Chromium-only.
- **Kept, on purpose:** the expanded region's presence hook. Rendering it always (collapsed with grid 0fr and
  `inert`) looked like it would remove the hook, but the line clamp must come back only after the collapse has
  finished (else the text snaps to its ellipsis mid-animation), and that signal is the same hook. Always-mounted
  would only add `inert` and hiding rules.

## 28. A learning version, next to the real one

- **What:** `notification-center-learn/`, six numbered files plus a README walkthrough. Same three layers (store →
  brain hooks → display components), about a fifth of the size, for readers who know basic React. Not published in
  the registry, not exported. The demo page gets two tabs: Component and Learn.
- **CSS where it can:** the panel fades in with `@starting-style`; expand is the grid `0fr → 1fr` row, with the
  details always rendered and `inert` while collapsed (no presence hook needed for it); hover/focus reveal and
  smooth scroll as in §27.
- **Broke:** `usePresence` with `useEffect` sometimes missed a short fade's `transitionend` (the fade was over before
  the listener was attached), so only the safety timer removed the panel. Fixed with `useLayoutEffect`. Also,
  Radix gives the panel `role="dialog"`; the section sets `role="region"` explicitly to win.
- **Tested:** `tests/browser/notification-center-learn.test.tsx` covers open focus, arrows and wrapping, one at a
  time and `inert`, Escape (collapse, then close after the fade), dismiss, Clear all and the status.

## 29. The rebuild, finished: reusable hooks, and an opt-in shadcn theme

- **What:** the hand-built version (layers 1–7 of `ROADMAP.md`) brought to v1's feature set: avatars, relative times,
  unread dots, quick actions, expanded details and actions, the bell's sonar and the opening cascade, the badge ping,
  the live region, `store.update` / `markAllRead`, and the shadcn install. The user's own store, hooks and components
  stay the base; v1 code was only ported where the rebuild had no equivalent.
- **One concern per hook, each reusable alone:** `usePresence` (now also the expanded card's collapse), `useEntrance`
  (placed → entered), `useUnread`, `useRise` (a key that changes when a number goes up: the ping), `useAnnouncer`,
  `useNow`, next to the existing `useExit`, `useSwipe`, `useLineClamp`, `useRovingFocus`, `useControllableState`.
  `useNotificationCenter` / `useNotification` only compose them.
- **Themes:** the portfolio look stays the default everywhere. `theme="shadcn"` sets `data-nc-theme="shadcn"` on every
  `data-nc` element, and one block in `tokens.css` maps each colour, the radius and the font to the host's shadcn
  variables, so light and dark follow that project. Chosen over "read shadcn variables when present": a shadcn
  project can still keep our look, and nothing changes silently when a variable happens to exist.
- **No portal:** the panel renders next to the bell (as in v1), so it inherits the theme and stays inside the demo
  container.
- **Fixed on the way:** `usePresence` counted a child's bubbling `transitionend` (a hover fade) as the element's own
  exit; it now checks the target. Reduced motion no longer sets `transition: none` (that made `usePresence` wait for
  its timeout); the motion tokens shorten everything instead.
- **Micro-interactions:** the avatar leans in (×1.04) while its card is hovered or open, a loaded image settles in from
  0.92 over the initials, the unread dot pops on the move spring, and every control presses (`--nc-press-scale`).
  All are 1 with reduced motion.
- **Tested:** `tests/browser/notification-center.test.tsx` (badge and unread, arrows, Enter/Escape, Delete and focus,
  quick action, Clear all and its announcement, a new arrival's ping, the shadcn mapping).

## 30. Shared hooks live in app/lib/hooks, and ship with what uses them

The notification center's generic hooks (presence, entrance, controllable state, roving focus, swipe, line clamp,
announcer, rise, now) and their helpers (dom, motion, merge-props) moved to `app/lib/hooks`, so any demo can use
them. They stay portable: React and siblings only, no component's tokens or markup (selectors and custom-property
names are options; `use-swipe` and `use-line-clamp` gained them). A unit test holds that.
- **Install stays one command.** The registry build copies the shared hooks a component imports into its `hooks/`
  folder and rewrites the import, so `npx shadcn add …/notification-center.json` is still self-contained.
- **Each hook is also its own registry item** (`/r/use-presence.json`, type `registry:hook`, helpers included), for
  reuse in other projects.
- Component-specific hooks stay with the component: `use-exit` (the card's `--nc-exit-*` choreography), `use-unread`
  (the store), and the two composers.


## 31. Hold to confirm: one hook, two bodies, forks decided

A press-and-hold button for destructive actions (`app/demos/hold-to-confirm`), published as `/r/hold-to-confirm.json`.
The spec is `docs/hold-to-confirm.md`; the passes are its `ROADMAP.md`. Forks, as decided:
- **Leaving mid-hold (1):** pointer capture plus a 40px cancel zone. **Progress (3):** a CSS transition plus a timer of
  the same length; the live state in a ref so confirm fires once. **Cancel (7):** slide back over a third of the hold.
- **Keyboard (2):** press twice (arm, then confirm), disarmed by Esc, blur or 3s. Told apart by `click.detail === 0`.
- **Screen reader (5):** silent while filling; a live region beside the button announces armed, done, failed.
- **Reduced motion (4):** progress in 4 steps; decoration (slide back, lift, shake, drawing) goes.
- **Success (6):** a check for 800ms; failure shows "Couldn't …" and a red border.
- **Look:** the portfolio `.btn` for the bar, a 56px ring for the icon-only body; colours from the shell's variables
  with raw fallbacks; one own colour, `--hold-danger` (#b71c1c light, 4.9:1 on its tint over the stage; #ff8a80 dark).
- **Install command** moved from the notification center demo to `~/design-system` (`<InstallCommand name>`, styles in
  `portfolio.css`), so every component demo shows the same one.
- **Sizes and theme (later):** `size` sm / md / lg = 32 / 36 / 40px, so sm matches the playground's `.btn` exactly and
  md matches shadcn's default button; the ring is as tall as the bar (xl 56px for heroes). `theme="shadcn"` maps to a
  shadcn project's variables, as the notification center does. The bar and the ring share one interaction language.
- **Pills and variants (later):** every hold bar is a pill; `variant="secondary"` (filled, no hairline) for rows of
  quiet buttons, next to `.btn` made secondary with utilities in the demo (the shell's `.btn` is unchanged).
- **The demo is a real case (later):** a project list built only from design-system primitives (`.card`, `.rows`,
  `label`, `.btn-secondary`, `.btn-pill`, colour roles), so a change to the playground's design system changes it too.
- **Deploy, not delete (later):** your call: holding to delete a project felt too risky to showcase. **Options:**
  send invoices, publish drafts, approve requests, deploy releases. **Picked (you):** deploy releases. Red for a
  deploy would say "danger", so the component gained `tone="neutral"` (the hold in the text colour; errors stay red).
- **Raised card (later):** your note: in dark mode the card looked below the stage (`--bg` #18181a under the stage's
  #1c1c1f). Added the `--raised` token (white light, `hsl(240 3% 14%)` dark, under `bg-200` so secondary buttons
  still read on it) and its text pairs to `contrast-pairs.ts`.
- **Dark hairline (later):** your value: dark `--line` is `rgb(73 73 73 / 40%)` (was `rgb(125 125 125 / 40%)`),
  shell-wide; `--line-strong` unchanged.
- **A keyboard list (later):** your question: arrows between rows, Enter twice to act. **Picked:** the rings, not the
  rows, are the roving items (the ring is the only thing a row does; a focusable row would be a stop with nothing to
  do), with the shared `useRovingFocus`. Focus follows removals (next row, else previous, else the empty state's
  button), and the keys are shown in the card header, since nobody tries arrows they don't know about.
- **Simpler cards (later):** your note: no row numbers, dividers edge to edge. The portfolio's `.rows` (a link list:
  inset hairlines, siblings dim on hover) gave way to a new `.card-list` in the design system: full-width hairlines,
  no dimming, the focused row tinted so arrowing shows where you are. Meta lines shortened.
- **Deploy icon and a style switch (later):** your notes: the up arrow read as "upload", so the deploy icon became a
  rocket, then (your call: "not the one") a paper plane (Lucide's "send", ISC). A Secondary / Outline chip pair was tried, then removed with the
  duration chips (your call): under the card only "Make it fail" stays. Row text down to 14 / 12px, like the footer.
  The demo's holds are back to the component's default, `outline` (your call, after seeing both).
- **The wait before the check (later):** your question: why a delay after the second press? It's `onConfirm` running
  (the demo fakes a deploy). **Options:** a check at once (optimistic); keep waiting but say so. **Picked:** say so:
  a check that flips to "Couldn't deploy" would lie. A `working` label ("Deploying…") shows and is announced at once,
  `aria-busy` while it runs, the pulse after 150ms. (Redone on main: the first version was never committed.)
- **Simpler (later):** your notes: fewer rows, smaller and quieter text, one border colour, simpler code. Two releases
  and the total; 13px names; meta 11px in `--secondary`, as the sidebar's meta. **Not** a lighter grey: `--secondary`
  is 4.95:1 on the card, near the 4.5:1 floor, and anything fainter fails on the focused row's tint. The buttons'
  hairline moved from `--line-strong` to `--line`, the sidebar's and the card's. The visible keyboard hint became a
  screen-reader description (the arrows still work; Tab still reaches every ring through the list's one stop).
- **A call to action (later):** your ask: some colour, the blue used elsewhere. "Deploy everything" is
  `variant="primary"`, filled with the orb blue. Your follow-ups: white text in dark too, and blue on the small
  buttons. So: new tokens `--accent-fill` (#1a6fe8 in both themes; the dark `--accent` is a light blue for links, and
  white on it is 2.2:1) and `--on-accent` (white, 4.7:1), tested in `contrast-pairs.ts`; the hold washes black over
  the blue (a white wash would drop the label to 3.4:1). The rows' rings take `tone="accent"`: your correction, only the
  filled progress is blue (3.35:1 on the dark card, a UI pair); the button itself stays black, grey hairline, black
  icon (a first try also tinted the hairline and icon). Done: the ring stays blue around a black check (a green
  check was tried, and dropped at your call).
- **The user's theme by default (later):** your point: someone installing the component should get their own
  configuration, and only the playground's demos should use its blue. **Was:** `theme="portfolio"` by default, our
  values as fallbacks, and `tone="accent"` read our `--accent-fill` even under shadcn. **Now:** `theme="shadcn"` by
  default (their `--primary`, `--foreground`… with shadcn's stock neutral values as fallbacks); the demo passes
  `theme="portfolio"`. This reverses §31's "opt-in shadcn" for hold to confirm only; the notification center still
  defaults to the portfolio theme (a follow-up).
- **Touch (later):** your report: on mobile the finger hides the progress. **Options:** a bigger ring on touch; the
  row fills instead; the caption shows the progress beside the ring. **Picked:** the caption (the component can do it
  alone, wherever the ring sits), then **replaced at your call by a halo**: on `pointer: coarse` the held ring grows
  1.6× past the fingertip (the button keeps its size); plus a 44px touch area. Then, your report: on desktop the
  feedback was too small to see; the same halo, subtler (1.2×), for mouse holds too. Also fixed: a dead pointer could lock the button.
- **Raised primary (hold to confirm demo):** your ask, after Untitled UI's subtle thickness. The playground's blue bar
  gets a hairline a step lighter than its blue, a faint light line along the top inside and a soft shadow below, so it
  reads as a key a few px thick. Only with `theme="portfolio"`; the shadcn default stays flat.
- **Empty state, no flicker:** your report: "deploy all" flickered on reaching the empty state. The rows folded, then
  the footer and the empty state swapped in one frame, so the centred card jumped. Now the footer folds with the last
  rows and the empty state unfolds in the same 300ms: one smooth height change (measured: no frame over 5px).

## 32. One motion feel across the site

- **Report:** some things bounced, others were linear or used the browser's `ease`: the site didn't feel like one hand.
- **Found:** the design system had three curves, but four strays sat beside them (browser `ease`/`ease-out`
  keywords, mood-ui's own curve and Motion spring, the notification center's own ease-out).
- **Options:** keep springy and unify; go calm (no overshoot anywhere). **Picked:** springy, unified (your call).
- **Rule** (the notification center's roles, made site-wide): small things that move spring; big surfaces, size
  changes, fades and colours ease out; progress and spinners run on the clock (linear); idle breathing loops.
  Two tokens added (`--ease-clock`, `--ease-loop`), `motion.ts` for Motion, and a test that fails on any other curve.
- **Changed feel:** mood-ui's bar and cards now spring on the site's curve; its canvas pan settles without a bounce;
  the notification center's fades use the site's ease-out (its §5 "true ease-out" is superseded). Its springs stay.

## 33. Every demo can say how to try it

- **Report:** looking at a demo, you can't tell what it shows or what to do with it.
- **Picked:** an optional `tryIt` list in meta (up to 5 short steps), shown as "Try" in the About panel; the demo's
  name in the toolbar now opens that panel too (the first place you'd click). Hold to confirm has its steps.

## 34. A demo's status is a dot, not a word

- **Report:** "Ready" / "Work in progress" as words looked like clutter beside the name.
- **Picked:** one dot everywhere (sidebar, the demo's toolbar, the home list): ready is the orb's blue with a faint
  ring of it, work in progress a hollow grey ring. The word stays for screen readers and in the tooltip; the About
  panel still spells it out. Contrast: blue on bg and bg-100 checked as UI (3:1) in both themes.
- **Then:** every demo is ready, so the sidebar's dot said nothing. It now marks the page you're on (the blue dot),
  and nowhere else in the sidebar; the toolbar and the home list keep the status dot.
