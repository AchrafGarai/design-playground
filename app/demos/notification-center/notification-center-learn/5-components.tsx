// 5 · THE COMPONENTS
// Everything you see on screen. These components hold almost no logic: they ask the brains (3-use-center.ts and
// 4-use-notification.ts) through the noticeboards (2-context.ts) and render what they're told. The look is all in
// 6-styles.css, which targets the data-learn="…" attribute on each part.

import { Popover } from "radix-ui";
import type * as React from "react";
import { BellIcon } from "../demo-icons";
import { ChevronIcon, XIcon } from "../notification-center/icons";
import type { Store } from "./1-store";
import { CenterContext, ItemContext, useCenter, useItem } from "./2-context";
import { useNotificationCenter } from "./3-use-center";
import { useNotification } from "./4-use-notification";

// ─── BLOCK 1: The root: runs the brain, pins it on the board ───
// <LearnCenter> renders nothing of its own. It runs the center's hook once and shares the result with every part
// inside it. Popover.Root (from Radix, a library of accessible building blocks) handles opening and closing: it
// calls setOpen on a bell click, on Escape and on a click outside.

export function LearnCenter({ store, children }: { store: Store; children: React.ReactNode }) {
  const center = useNotificationCenter(store);
  return (
    <CenterContext.Provider value={center}>
      <Popover.Root open={center.open} onOpenChange={center.setOpen}>
        {children}
      </Popover.Root>
    </CenterContext.Provider>
  );
}

// ─── BLOCK 2: The bell and its badge ───
// Popover.Trigger makes the button open and close the panel, and adds aria-expanded for screen readers.
// The badge is only decoration (aria-hidden), so the count goes into the bell's own label instead.
// data-nc on the bell gives it the colour and size tokens from tokens.css.

export function LearnBell() {
  const { items } = useCenter();
  return (
    <Popover.Trigger data-nc="" data-learn="bell" aria-label={`Notifications, ${items.length}`}>
      <BellIcon />
      <LearnBadge />
    </Popover.Trigger>
  );
}

function LearnBadge() {
  const { items } = useCenter();
  if (items.length === 0) {
    return null;
  }
  return (
    <span data-learn="badge" aria-hidden="true">
      {items.length > 9 ? "9+" : items.length}
    </span>
  );
}

// ─── BLOCK 3: The panel ───
// Rendered while `mounted` is true, which lasts until the close fade has finished (usePresence, 3-use-center.ts).
// `forceMount` tells Radix not to remove it on its own the moment the popover closes: we decide when it goes.
// Radix calls the panel a "dialog". asChild lets our own <section> replace Radix's element, and role="region"
// (a named area of the page) replaces "dialog", because the panel doesn't trap focus the way a dialog would.

export function LearnPanel({ children }: { children: React.ReactNode }) {
  const center = useCenter();
  if (!center.mounted) {
    return null;
  }
  return (
    <Popover.Content
      asChild
      forceMount
      side="bottom"
      align="center"
      onOpenAutoFocus={(event) => {
        // By default Radix focuses the first button inside. We focus the panel itself, so a keyboard user starts
        // at the top and the first arrow press enters the list.
        event.preventDefault();
        center.panelRef.current?.focus();
      }}
      onEscapeKeyDown={center.onEscapeKeyDown}
    >
      <section
        ref={center.panelRef}
        id={center.panelId}
        // A <section> is a region already, but Radix adds role="dialog"; saying it again here wins over Radix's.
        // biome-ignore lint/a11y/noRedundantRoles: needed to override the role Radix passes down
        role="region"
        aria-label="Notifications"
        tabIndex={-1}
        data-nc=""
        data-learn="panel"
        data-state={center.open ? "open" : "closed"}
        onKeyDown={center.onPanelKeyDown}
      >
        {children}
      </section>
    </Popover.Content>
  );
}

// ─── BLOCK 4: The list, the empty state, Clear all ───
// The list renders one <LearnCard> per notification. `key` tells React which card is which, so when one is
// removed React removes that exact card instead of re-using its DOM for the next one.
// The empty message is a "status": screen readers announce it when it appears, so dismissing the last card is heard.

export function LearnList() {
  const { items } = useCenter();
  if (items.length === 0) {
    return null;
  }
  return (
    <ul data-learn="list">
      {items.map((item) => (
        <LearnCard key={item.id} id={item.id} />
      ))}
    </ul>
  );
}

export function LearnEmpty() {
  const { items } = useCenter();
  if (items.length > 0) {
    return null;
  }
  return (
    <div role="status" data-learn="empty">
      You're all caught up
    </div>
  );
}

export function LearnClearAll() {
  const { items, dismissAll } = useCenter();
  if (items.length === 0) {
    return null;
  }
  return (
    <button type="button" data-learn="clear-all" onClick={dismissAll}>
      Clear all
    </button>
  );
}

// ─── BLOCK 5: One card ───
// <LearnCard> runs the card's brain and pins it on the item board, so each part below can read it with useItem().
// If the data is gone (the card was just dismissed), it renders nothing.

export function LearnCard({ id }: { id: string }) {
  const card = useNotification(id);
  if (card.data === undefined) {
    return null;
  }
  return (
    <ItemContext.Provider value={card}>
      <li {...card.getCardProps()}>
        <CardAvatar />
        <div data-learn="body">
          <CardSummary />
          <CardToggle />
          <CardDismiss />
          <CardDetails />
        </div>
      </li>
    </ItemContext.Provider>
  );
}

// ─── BLOCK 6: The card's parts ───
// Each part reads the card board and spreads its prop getter. Splitting them up is what makes a custom card
// possible later: rearrange the parts, and the behaviour comes along because it lives in the hook, not here.

function CardAvatar() {
  const { data } = useItem();
  if (data?.avatar) {
    // alt="" because the title right next to it already says who it is; repeating it would be noise.
    return <img data-learn="avatar" src={data.avatar} alt="" />;
  }
  const initials = (data?.title ?? "")
    .split(" ")
    .slice(0, 2)
    .map((word) => word.charAt(0).toUpperCase())
    .join("");
  return (
    <span data-learn="avatar" aria-hidden="true">
      {initials}
    </span>
  );
}

function CardSummary() {
  const { data, ids, getSummaryProps } = useItem();
  return (
    <div {...getSummaryProps()}>
      <span id={ids.title} data-learn="title">
        {data?.title}
      </span>
      {data?.description && (
        <span id={ids.description} data-learn="description">
          {data.description}
        </span>
      )}
    </div>
  );
}

function CardToggle() {
  const { canExpand, getToggleProps } = useItem();
  if (!canExpand) {
    return null;
  }
  return (
    <button {...getToggleProps()}>
      <ChevronIcon />
    </button>
  );
}

function CardDismiss() {
  const { getDismissProps } = useItem();
  return (
    <button {...getDismissProps()}>
      <XIcon />
    </button>
  );
}

/** Three nested boxes, each with one job, so CSS can animate the height (see 6-styles.css, block 6). */
function CardDetails() {
  const { data, canExpand, getDetailsProps } = useItem();
  if (!canExpand) {
    return null;
  }
  return (
    <div {...getDetailsProps()}>
      <div data-learn="details-clip">
        <div data-learn="details-content">{data?.details}</div>
      </div>
    </div>
  );
}

// ─── How this connects ───
// The demo page (../index.tsx, the "Learn" tab) composes these: <LearnCenter store={store}> around <LearnBell />
// and <LearnPanel> holding a heading, <LearnList />, <LearnEmpty /> and <LearnClearAll />. The store comes from
// createStore() in 1-store.ts. 6-styles.css gives every data-learn part its look.
