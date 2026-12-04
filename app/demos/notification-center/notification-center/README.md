# Notification center

A bell that opens a panel of persistent, expandable notifications: avatars, relative times, unread dots, a quick
action, details and actions when expanded, swipe to dismiss, Clear all, full keyboard and screen-reader support.
Plain CSS themed by tokens, so it looks the same in any project, or follows a shadcn/ui project's theme on request.

## Install

```bash
npx shadcn@latest add https://<this-site>/r/notification-center.json
```

It copies this folder into your components folder and installs `radix-ui`, `class-variance-authority`, `clsx` and
`tailwind-merge` (for the vendored button in `ui/`). Needs React 19 and Tailwind v4 for that button; the rest is
plain CSS.

## Use

```tsx
import "./notification-center/tokens.css"; // the theme: CSS custom properties, scoped to [data-nc]
import "./notification-center/styles.css"; // the look
import {
  createStore, NotificationCenter, NotificationClearAll, NotificationList, NotificationPanel, NotificationTrigger,
} from "./notification-center";

const store = createStore(); // module level, or useMemo: one per center

<NotificationCenter store={store}>
  <NotificationTrigger />
  <NotificationPanel>
    <header data-nc-part="header"><h2>Notifications</h2></header>
    <NotificationList />
    <NotificationClearAll />
  </NotificationPanel>
</NotificationCenter>

const id = store.notify({
  title: "Build failed on main",
  description: "2 tests failing",
  source: "GitHub",
  time: new Date(),
  avatar: { src: "/github.png" },
  actions: [{ label: "Retry", variant: "default", onSelect: retry, dismissOnSelect: true }],
});
store.update(id, { title: "Build passed" });
```

## Themes

- **Default** (portfolio): nothing to do. Light and dark (a `.dark` ancestor).
- **shadcn**: `<NotificationCenter theme="shadcn">`. Every colour, the radius and the font come from the project's
  shadcn variables (`--popover`, `--border`, `--ring`, `--primary`…), so it matches that project, light and dark.
- **Your own**: override any `--nc-*` property from `tokens.css` on `[data-nc]` or an ancestor.

## Options

`<NotificationCenter>` takes `store`, `theme`, `labels` (every string, for localisation), `open` / `defaultOpen` /
`onOpenChange`, and `expanded` / `onExpandedChange` (which card is open). Each pair works controlled or not.

## Behaviour

- **Keyboard:** the bell opens the panel and focuses it; ↓/↑ move through the cards, Home/End jump, Enter/Space
  expand, Delete/Backspace dismiss, Esc collapses an open card before it closes the panel.
- **Swipe** right to dismiss; a short drag springs back, a flick keeps its speed. Vertical drags scroll.
- **Dismiss** is two overlapping phases: the card leaves, then its gap closes. Clear all staggers them.
- **Unread:** opening clears the badge; cards keep their dot until the panel closes. The badge pings when something
  arrives while it's closed.
- **Screen readers:** one polite live region announces arrivals and "All notifications cleared".
- **Reduced motion:** short fades instead of travel. **Windows High Contrast:** real borders and system colours.

## Files

```
index.ts           public exports
store.ts           createStore: notify, update, dismiss, markAllRead
tokens.css         the themes (default + shadcn) · styles.css the look
components/        center.tsx (bell, badge, panel, list, empty, Clear all) · notification.tsx (one card)
hooks/             one concern each:
  use-notification-center / use-notification   compose the ones below
  use-exit         a card's two-phase exit · use-unread  read state
  the rest are shared hooks (app/lib/hooks in the playground, copied here on install), each also installable alone:
  use-presence     keep something mounted while it animates out (panel, expanded card)
  use-entrance     a popover's entrance: placed → entered (the opening cascade)
  use-swipe        swipe to dismiss · use-line-clamp  clamp + full height
  use-roving-focus arrow-key focus · use-controllable-state  controlled or not
  use-rise         "it went up" (badge ping) · use-announcer  live region · use-now  shared clock
  dom · motion · merge-props   small helpers they share
```
