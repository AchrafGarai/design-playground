/**
 * Notification center: the public API, as a specification (the implementation is in components/ and hooks/).
 *
 * Shape: a ghost bell (trigger + badge) opens an anchored, non-modal popover listing persistent notifications.
 * Each card has a collapsed and an expanded form. Three layers, each built on the one below:
 *   1. useNotificationCenter / useNotification: headless hooks (state, prop getters, data-* attributes)
 *   2. compound components: thin, unstyled wrappers around the hooks
 *   3. a store + notify(): imperative, usable from anywhere (fetch handlers, sockets), returns a handle
 *
 * Radix principles, and how each shows up here:
 * - Unstyled by default: parts render plain elements with data-* state and no classes. The demo's look lives in
 *   tokens.css + the demo's own classNames, so a consumer can restyle without fighting defaults.
 * - Open architecture: one component per part (Trigger, Badge, Panel, List, Notification, Title…), so consumers
 *   can reorder, wrap or omit parts instead of passing a config object.
 * - asChild: every part that renders an interactive element accepts asChild (radix Slot), so the bell can be the
 *   consumer's own Button and keep its semantics, refs and handlers merged.
 * - Uncontrolled by default, controlled escape hatch: open, expanded and the item list all work with no props;
 *   open/onOpenChange, expanded/onExpandedChange and an external store take control when needed.
 * - API consistency: every controllable value follows the same `x / defaultX / onXChange` triplet; every part
 *   forwards refs and spreads native props; every state is a data-* attribute with the same names everywhere.
 *
 * data-* attributes (the styling contract):
 *   root, trigger, panel:  data-state="open" | "closed"
 *   badge:                 data-count="<n>", data-pinging (while the sonar ping runs), absent when count is 0
 *   panel:                 data-empty (no items), data-side="bottom" | "top"
 *   notification:          data-state="expanded" | "collapsed", data-swiping, data-dismissing, data-entering,
 *                          data-swipe-direction="left" | "right", data-unread, data-expandable, data-clamped
 *   (Hover and focus are plain CSS: :hover, :focus-within.)
 *   expanded:              data-state="open" | "closed"
 *
 * Open decisions (marked @pending): defaults shown are recommendations, not yet chosen.
 */
import type * as React from "react";

/* ───────────────────────────── Data ───────────────────────────── */

export type NotificationId = string;

export interface NotificationAvatarData {
  src?: string;
  /** Required with src; describes the person/app, not the image. */
  alt?: string;
  /** Shown while src loads or if it fails (initials, an emoji). Nothing → a neutral placeholder. */
  fallback?: React.ReactNode;
}

export interface NotificationActionData {
  label: string;
  /** Icon-only quick actions still need `label`: it becomes the accessible name. */
  icon?: React.ReactNode;
  variant?: "default" | "ghost" | "danger";
  /** Default false. True closes the card after onSelect resolves. */
  dismissOnSelect?: boolean;
  onSelect?: (handle: NotificationHandle) => void | Promise<void>;
}

export interface NotificationData {
  /** Defaults to a generated id. Passing an existing id updates that notification instead of adding one. */
  id?: NotificationId;
  title: React.ReactNode;
  /** One line in the collapsed form, clamped. */
  description?: React.ReactNode;
  /** Only rendered in the expanded form. A card expands if it has details, actions, or text cut off by the clamp. */
  details?: React.ReactNode;
  avatar?: NotificationAvatarData;
  /** Source label ("GitHub", "Calendar"). Shown as meta; grouping by source is @pending (brief item 10). */
  source?: string;
  /** Rendered relative ("2 min ago") with the absolute time in a <time dateTime>. */
  time?: Date;
  /** The side action in the collapsed form, shown on hover/focus/touch. */
  quickAction?: NotificationActionData;
  /** The action row in the expanded form. */
  actions?: NotificationActionData[];
  /** Default true. Read state drives the badge count and data-unread. */
  unread?: boolean;
}

export interface NotificationHandle {
  readonly id: NotificationId;
  update(patch: Partial<Omit<NotificationData, "id">>): void;
  dismiss(): void;
  expand(): void;
  collapse(): void;
  markRead(): void;
}

/* ───────────────────────────── Store + imperative API ───────────────────────────── */

export interface NotificationStore {
  notify(data: NotificationData): NotificationHandle;
  dismiss(id: NotificationId): void;
  /** Staggered by --nc-stagger; reduced motion makes it simultaneous. */
  dismissAll(): void;
  markAllRead(): void;
  get(id: NotificationId): NotificationHandle | undefined;
  getSnapshot(): readonly (NotificationData & { id: NotificationId })[];
  subscribe(listener: () => void): () => void;
}

export interface NotificationStoreOptions {
  initial?: NotificationData[];
  /** Default 50. Oldest are dropped past this; the badge still caps at `NotificationBadge max`. */
  limit?: number;
}

export declare function createNotificationStore(options?: NotificationStoreOptions): NotificationStore;

/**
 * A default store, so `notify()` works with a bare <NotificationCenter /> (like Sonner's toast()).
 * It is GLOBAL: every center without a `store` prop shows the same notifications. Pass your own store
 * (createNotificationStore) to a center for isolation, e.g. two centers on one page.
 */
export declare const notify: NotificationStore["notify"] & {
  dismiss: NotificationStore["dismiss"];
  dismissAll: NotificationStore["dismissAll"];
};

/* ───────────────────────────── Headless hooks ───────────────────────────── */

export interface NotificationLabels {
  /** The bell's accessible name, e.g. "Notifications, 3 unread". */
  trigger: (unread: number) => string;
  panel: string;
  dismiss: string;
  dismissAll: string;
  /** The disclosure button's name. Its state is aria-expanded, so there is no separate "collapse" label. */
  expand: string;
  empty: string;
  /** Polite announcement when one notification arrives. */
  announce: (data: NotificationData) => string;
  /** Announced instead when several arrive at once, e.g. "20 new notifications". */
  announceMany: (count: number) => string;
  /** Announced after dismiss-all. */
  cleared: string;
  /** Read as part of an unread card's description. */
  unread: string;
  /** The expanded action row's group label, e.g. "Actions for Build failed". */
  actions: (title: string) => string;
  /** Panel description: how to move through cards with the keyboard. */
  keyboardHint: string;
}

export interface UseNotificationCenterOptions {
  /** Default: the module's default store (the one `notify` writes to). */
  store?: NotificationStore;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  /**
   * @pending (brief item 4) One expanded card at a time, or several.
   * Recommendation: "single" (opening one collapses the last, so the list never grows by more than one card's
   * details and the pointer stays roughly where it was).
   */
  expandMode?: "single" | "multiple";
  /**
   * Default "right". "none" disables swipe; dismiss stays available via the button and keyboard.
   * A release dismisses when the projected position (offset + velocity × coast) passes 50% of the card's width;
   * dragging the other way rubber-bands. Vertical drags scroll the panel. Controls inside a card never start a swipe.
   */
  swipeDirection?: "left" | "right" | "none";
  /** Default: true. Opening the panel marks everything visible as read and clears the badge. */
  markReadOnOpen?: boolean;
  labels?: Partial<NotificationLabels>;
}

type PropGetter<E extends keyof React.JSX.IntrinsicElements> = (
  props?: React.ComponentPropsWithRef<E>,
) => React.ComponentPropsWithRef<E> & Record<`data-${string}`, string | undefined>;

export interface NotificationCenterState {
  open: boolean;
  setOpen(open: boolean): void;
  items: readonly (NotificationData & { id: NotificationId })[];
  unread: number;
  store: NotificationStore;
  getTriggerProps: PropGetter<"button">;
  getBadgeProps: PropGetter<"span">;
  getPanelProps: PropGetter<"div">;
  getListProps: PropGetter<"ul">;
  getDismissAllProps: PropGetter<"button">;
}

export declare function useNotificationCenter(options?: UseNotificationCenterOptions): NotificationCenterState;

export interface UseNotificationOptions {
  id: NotificationId;
  expanded?: boolean;
  defaultExpanded?: boolean;
  onExpandedChange?: (expanded: boolean) => void;
  /** Fires after the exit motion finishes, not when it starts. */
  onDismiss?: () => void;
}

export interface NotificationState {
  data: NotificationData & { id: NotificationId };
  expanded: boolean;
  canExpand: boolean;
  swiping: boolean;
  dismissing: boolean;
  handle: NotificationHandle;
  getItemProps: PropGetter<"li">;
  /** The card's focusable body: role="article", the roving arrow-key stop, named by the title. */
  getSummaryProps: PropGetter<"div">;
  /** The disclosure button (aria-expanded). Only rendered when the card can expand. */
  getToggleProps: PropGetter<"button">;
  /** Wraps details/actions; measured for the height animation, only mounted while expanded. */
  getExpandedProps: PropGetter<"div">;
  getQuickActionProps: PropGetter<"button">;
  getDismissProps: PropGetter<"button">;
  /** Actions never start a swipe or a toggle (brief item 21). */
  getActionProps: (action: NotificationActionData) => React.ComponentPropsWithRef<"button">;
}

/** Must be called under <NotificationCenter> (reads its context). */
export declare function useNotification(options: UseNotificationOptions): NotificationState;

/* ───────────────────────────── Compound components ───────────────────────────── */

/** Every part: the element's own props (ref included) plus `asChild`. */
export type PartProps<E extends keyof React.JSX.IntrinsicElements> = React.ComponentPropsWithRef<E> & {
  asChild?: boolean;
};

/** Root: provider only, renders no element. */
export interface NotificationCenterProps extends UseNotificationCenterOptions {
  children?: React.ReactNode;
}
export declare function NotificationCenter(props: NotificationCenterProps): React.JSX.Element;

/** The ghost bell: aria-expanded + aria-controls (no aria-haspopup="dialog": the panel is not a dialog). */
export declare function NotificationTrigger(props: PartProps<"button">): React.JSX.Element;

export interface NotificationBadgeProps extends PartProps<"span"> {
  /** Default 9: above it, shows "9+". */
  max?: number;
  /** Default true: pings (sonar) when the unread count goes up while closed. */
  ping?: boolean;
}
/** Visual only (aria-hidden); the count is in the trigger's accessible name. Renders nothing at 0. */
export declare function NotificationBadge(props: NotificationBadgeProps): React.JSX.Element | null;

export interface NotificationPanelProps extends PartProps<"div"> {
  /** Default "bottom". Flips to "top" when there is no room below. */
  side?: "bottom" | "top";
  align?: "start" | "center" | "end";
  /** Default true: the sonar ring + cards cascading out from the bell on open. */
  sonar?: boolean;
}
/** Non-modal popover: Esc and outside click close it, focus returns to the bell, no trap, page stays usable. */
export declare function NotificationPanel(props: NotificationPanelProps): React.JSX.Element;

export interface NotificationListProps extends Omit<PartProps<"ul">, "children"> {
  /** Render each item. Default renders the standard card from the data (avatar, title, description, actions). */
  children?: (item: NotificationData & { id: NotificationId }) => React.ReactNode;
}
export declare function NotificationList(props: NotificationListProps): React.JSX.Element;

/** Rendered only when the list is empty. */
export declare function NotificationEmpty(props: PartProps<"div">): React.JSX.Element | null;
export declare function NotificationDismissAll(props: PartProps<"button">): React.JSX.Element | null;

export interface NotificationProps extends PartProps<"li">, Omit<UseNotificationOptions, "id"> {
  id: NotificationId;
}
export declare function Notification(props: NotificationProps): React.JSX.Element;

export declare function NotificationAvatar(props: PartProps<"span">): React.JSX.Element;
export declare function NotificationTitle(props: PartProps<"span">): React.JSX.Element;
export declare function NotificationDescription(props: PartProps<"span">): React.JSX.Element;
export declare function NotificationTime(props: PartProps<"time">): React.JSX.Element | null;
/**
 * The card's body (title, time, description): always a focusable role="article", never a button, so its role
 * can't change with the window size. Arrow keys move between summaries; Enter/Space and a click expand.
 */
export declare function NotificationSummary(props: PartProps<"div">): React.JSX.Element;
/** The disclosure button (the chevron): aria-expanded, rendered only when there is something to expand. */
export declare function NotificationToggle(props: PartProps<"button">): React.JSX.Element | null;
/** Only rendered while expanded. */
export declare function NotificationExpanded(props: PartProps<"div">): React.JSX.Element | null;
export declare function NotificationQuickAction(
  props: PartProps<"button"> & { action?: NotificationActionData },
): React.JSX.Element | null;
export declare function NotificationActions(props: PartProps<"div">): React.JSX.Element | null;
export declare function NotificationDismiss(props: PartProps<"button">): React.JSX.Element;

/*
 * Usage (what the demo page will be):
 *
 * <NotificationCenter>
 *   <NotificationTrigger asChild>
 *     <Button variant="ghost" size="icon"><BellIcon /><NotificationBadge /></Button>
 *   </NotificationTrigger>
 *   <NotificationPanel align="center">
 *     <header><h2>Notifications</h2><NotificationDismissAll>Clear all</NotificationDismissAll></header>
 *     <NotificationList>
 *       {(n) => (
 *         <Notification id={n.id}>
 *           <NotificationAvatar />
 *           <NotificationSummary><NotificationTitle /><NotificationTime /><NotificationDescription /></NotificationSummary>
 *           <NotificationQuickAction />
 *           <NotificationToggle />
 *           <NotificationDismiss />
 *           <NotificationExpanded>{n.details}<NotificationActions /></NotificationExpanded>
 *         </Notification>
 *       )}
 *     </NotificationList>
 *     <NotificationEmpty>You're all caught up</NotificationEmpty>
 *   </NotificationPanel>
 * </NotificationCenter>
 *
 * const handle = notify({ title: "Build failed", description: "main · 2 tests", actions: [{ label: "Retry" }] });
 * handle.update({ title: "Build passed" });
 */
