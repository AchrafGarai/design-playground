# Notification center: the learning version

A small copy of the notification center in `../notification-center/`, written to be read, not shipped. It has the
same three layers as the real one (a store, two "brain" hooks, components that only display) at about a fifth of the
size. Open it next to the original with the **Learn** tab on the demo page.

You need: React components, props, `useState` and `useEffect`. Everything else is explained where it appears.

## How to read it

Read the files in number order. Each one is cut into blocks (`// ─── BLOCK 1: … ───`) with two or three sentences
above each block: what it does and why it's needed. Each file ends with **How this connects**: who uses it and what
they get from it.

```
1-store.ts             the list of notifications, and notify()
2-context.ts           the shared noticeboard: useCenter(), useItem()
3-use-center.ts        the panel's brain: open or closed, the list, dismiss, which card is expanded
4-use-notification.ts  one card's brain: find my data, expand, dismiss, prop getters
5-components.tsx       bell, badge, panel, list, card
6-styles.css           the look, using the real tokens.css
```

## The walkthrough

**1. The store** ([1-store.ts](./1-store.ts)). The list of notifications lives outside React, in a plain object with
`notify()`, `dismiss()` and `dismissAll()`. That's why anything can add a notification (a button, a timer, a
server message) without passing props around. Every change makes a new array and calls the "listeners", which is how
React will hear about it.

**2. The context** ([2-context.ts](./2-context.ts)). Two noticeboards. The center's board holds the whole panel's
state; each card has its own board for its own state. Any component inside can read them with `useCenter()` or
`useItem()`, instead of receiving everything as props through every level.

**3. The center's brain** ([3-use-center.ts](./3-use-center.ts)). One hook holds what belongs to the whole center:

- the list, read from the store with `useSyncExternalStore`;
- whether the panel is open;
- which single card is expanded (one id, so "one at a time" comes for free);
- dismiss, plus the arrow keys and Escape.

It also has `usePresence`, which keeps the panel on screen until its closing fade has finished.

**4. One card's brain** ([4-use-notification.ts](./4-use-notification.ts)). Each card finds its own data by id and
works out whether it's expanded. It then hands out **prop getters**: functions that return every prop a part needs
(ARIA labels, ids, click handlers). The parts just spread them, so all of a card's behaviour sits in one file.

**5. The components** ([5-components.tsx](./5-components.tsx)). The bell, badge, panel, list, empty state,
Clear all, and the card with its parts. They contain almost no logic. Radix Popover does the opening and closing;
the hooks decide everything else.

**6. The styles** ([6-styles.css](./6-styles.css)). Every look is CSS, keyed on `data-learn="…"`, using the real
component's tokens (so dark mode and reduced motion just work). Four things that look like they'd need JavaScript
are pure CSS here:

- the panel's fade-in (`@starting-style`);
- the card's expand and collapse (a grid row animating from `0fr` to `1fr`);
- the controls appearing on hover or focus (`:hover`, `:focus-within`);
- smooth scrolling that respects reduced motion.

## What it keeps

The bell with its badge; the Radix Popover panel; expand and collapse, one card at a time; the dismiss button;
Clear all; the empty state, announced to screen readers; arrow keys between cards, wrapping at the ends; Escape (it
collapses an open card first, then closes, and focus returns to the bell); screen reader labels on every control; a
CSS height animation; a closing fade with `usePresence`.

## What the real version adds

| Feature | Where in the real version | Why it's harder |
|---|---|---|
| Swipe to dismiss | `hooks/use-swipe.ts`, `lib/motion.ts` | A drag must not fight scrolling or clicks, so it locks to one axis, captures the pointer, measures speed and predicts where a flick would land. |
| Controlled mode (`expanded` / `onExpandedChange`) | `hooks/use-expansion.ts`, `hooks/use-notification.ts` | Every path that collapses a card (Escape, another card opening, dismiss) must tell the owner, not just change internal state. |
| `asChild` on every part | `components/*.tsx` (Radix Slot), `lib/merge-props.ts` | Your element and ours have to become one: event handlers chained, refs combined, classes and styles merged without either side losing. |
| Opening cascade (cards ripple out of the bell) | `hooks/use-notification-center.ts` (`placed`, `entered`), `components/center.tsx`, `styles.css` | It has to wait until Radix has positioned the panel, and run backwards when the panel flips above the bell for lack of room. |
| Exit choreography | `hooks/use-exit.ts`, `hooks/use-dismissal.ts` | A dismissed card slides out, then its gap closes, with the two phases overlapping. A swiped card keeps the finger's speed, and Clear all staggers every card. |
| `labels` option (every string overridable) | `labels.ts`, `hooks/use-notification-center.ts` | Strings with counts and names ("3 new notifications", "Dismiss: Build failed") become functions, and every part has to read them from one place. |
| Line clamp measuring | `hooks/use-line-clamp.ts` | Truncated text must make a card expandable even without details, and the cut-off lines animate open with measured heights. That means observing size changes as they happen. |

**Also simpler here than in the real version:**

- **Focus after a dismiss:** focus goes to the panel; the real version moves it to the next card
  (`hooks/use-dismissal.ts`).
- **Tab stop in the list:** always the top card; the real version remembers the last card you were on
  (`hooks/use-roving-focus.ts`).
- **Missing entirely:**
  - a live region announcing new notifications (`hooks/use-announcer.ts`);
  - unread tracking and the badge ping (`hooks/use-notification-center.ts`);
  - relative times like "2 minutes ago" (`hooks/use-now.ts`);
  - quick actions and action buttons;
  - Delete to dismiss;
  - expanding a card from code through `notify()`'s handle.
