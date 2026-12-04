# Notification center: rebuild roadmap

Rebuilt layer by layer. Each layer works on its own before the next starts. The previous version is on the
`archive/notification-center-v1` branch, to look at, not to copy.

Stubs exist for layer 1 only. Ask for the next layer's stubs when you get there.

Ready-made, not part of the exercise: `icons.tsx`, `tokens.css`, `labels.ts`, `types.ts`, `hooks/use-exit.ts`, and the
shared hooks now in `app/lib/hooks` (`merge-props`, `dom`, `motion`, `use-swipe`, `use-line-clamp`).

## 1. Bare minimum

A store outside React with `notify` and `dismiss`, read into React with `useSyncExternalStore`. A bell that shows
how many notifications there are, a Radix Popover panel that opens and closes, and a list of titles, each with a
dismiss button. No animation and no custom keyboard handling: whatever Radix gives for free is enough.

Done when:
- [ ] `createStore` holds the list, `notify` adds to the top, `dismiss` removes, listeners hear every change
- [ ] `getSnapshot` returns the same array until something changes
- [ ] the bell shows the count and updates when "Send notification" is pressed
- [ ] clicking the bell opens and closes the panel; Escape and a click outside close it
- [ ] the panel lists every title; each dismiss button removes its card
- [ ] `pnpm check` passes

## 2. Expand and collapse

A card can open to show more (its description and details), and only one card is open at a time. The center holds
a single expanded id, so opening one card closes the other without extra code. The toggle is a real button with
`aria-expanded` and `aria-controls`.

Done when:
- [ ] clicking a card or its toggle expands it; clicking again collapses it
- [ ] expanding another card collapses the first
- [ ] the toggle reports its state with `aria-expanded`
- [ ] collapsed content can't be reached with Tab (`inert` or not rendered)
- [ ] cards without anything to show have no toggle

## 3. Close animation with your own usePresence

The panel fades out when it closes instead of vanishing. React removes an element as soon as you stop rendering it,
so write `usePresence(open)`: it keeps the panel mounted after `open` turns false, waits for the CSS transition to
end, then lets it go. The fade-in stays pure CSS (`@starting-style`).

Done when:
- [ ] closing the panel fades it out, then removes it from the DOM
- [ ] reopening mid-fade cancels the removal
- [ ] a safety timer removes it if no transition ever runs
- [ ] reduced motion closes instantly

## 4. Keyboard

The list behaves like one stop in the Tab order. Arrow keys move between cards and wrap at the ends. Escape
collapses an open card before it closes the panel. When a card is dismissed, focus moves to its neighbour (the next
card, else the previous, else the panel), so a keyboard user never loses their place.

Done when:
- [ ] Down/Up move focus between cards and wrap
- [ ] only one card is in the Tab order (roving tabindex)
- [ ] Escape with a card open collapses it; a second Escape closes the panel and focus returns to the bell
- [ ] dismissing a focused card focuses its neighbour
- [ ] the focused card scrolls into view

## 5. Accessibility

Every control has a name a screen reader can say, built from `labels.ts`. New notifications are announced
politely through a live region without moving focus. The empty state is a `role="status"`, so clearing the last
card is heard.

Done when:
- [ ] the bell's name includes the count ("Notifications, 3")
- [ ] dismiss and expand buttons name their card ("Dismiss: Build failed")
- [ ] the panel is a named region
- [ ] a new notification is announced once; several at once are announced as a count
- [ ] the empty state is announced
- [ ] all strings come from `labels.ts` and can be overridden

## 6. Controlled expansion with your own useControllableState

The expanded card can be owned by the parent (`expanded` / `onExpandedChange`) or left to the component. Write
`useControllableState`: one hook that reads the prop when it's given and internal state when it isn't, and always
calls the change handler. Every path that collapses a card (Escape, another card opening, dismiss) must go through it.

Done when:
- [ ] uncontrolled still works exactly as in layer 2
- [ ] passing `expanded` makes the parent the owner; the component never changes it by itself
- [ ] `onExpandedChange` fires for clicks, Escape, opening another card and dismissing the open one
- [ ] a demo control outside the panel can expand a card

## 7. Swipe and exit

Wire in the ready-made `use-swipe` and `hooks/use-exit.ts` (and `use-line-clamp`, both now in `app/lib/hooks`). Swiping a
card sideways dismisses it; a dismissed card slides out, then its gap closes; Clear all staggers every card.
The work here is connecting them: passing `DismissInfo` through dismiss, and keeping cards mounted while they exit.

Done when:
- [ ] a horizontal swipe past the threshold, or a fast flick, dismisses; a short drag springs back
- [ ] vertical drags still scroll the list
- [ ] dismissed cards animate out and the list closes the gap
- [ ] Clear all exits cards in a stagger
- [ ] reduced motion removes cards without the slide
- [ ] long descriptions clamp, and a clamped card can expand

## 8. Styling (done differently: plain CSS + tokens, with an opt-in shadcn theme; see docs/decisions.md §29)

Replace the minimal `styles.css` with Tailwind utilities on shadcn theme variables (`bg-popover`,
`text-muted-foreground`, `border`, `ring`…), keeping `tokens.css` for motion and sizes. It should look right in
light and dark, and fit into any shadcn project.

Done when:
- [ ] colours come from shadcn theme variables; no raw values in components
- [ ] light and dark both pass AA contrast
- [ ] hover, focus-visible and pressed states on every control
- [ ] `styles.css` holds only what Tailwind can't express (transitions, `@starting-style`)
- [ ] the demo page looks finished

## Finished

Layers 7 and 8 are done, plus v1's remaining features (avatars, times, unread, quick actions, expanded details and
actions, sonar, cascade, ping, announcer). Styling stayed plain CSS on tokens rather than Tailwind utilities, so the
component looks the same anywhere; `theme="shadcn"` follows a shadcn project's theme instead. See README.md.

