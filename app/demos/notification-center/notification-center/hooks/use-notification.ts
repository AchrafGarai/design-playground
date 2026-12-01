// One card's headless hook. Composes expansion (via the center), presence, line clamp, swipe and exit, and hands
// out prop getters for each part of the card. Read top to bottom: identity, expansion, gesture/exit, prop getters.
import * as React from "react";
import type { NotificationActionData, NotificationData, NotificationId, UseNotificationOptions } from "../api";
import { useCenter } from "../context";
import { isEditable, text } from "../lib/dom";
import { mergeProps } from "../lib/merge-props";
import type { StoredNotification } from "../store";
import { useExit } from "./use-exit";
import { useLineClamp } from "./use-line-clamp";
import { usePresence } from "./use-presence";
import { useSwipe } from "./use-swipe";

type Props = Record<string, unknown>;

export function useNotification(options: UseNotificationOptions) {
  const { id } = options;
  const center = useCenter();
  const { items } = center;
  const c = center.internal;
  const { expansion, roving, dismissal } = c;

  /* ── Identity ── */
  const index = items.findIndex((n) => n.id === id);
  const data = items[index] as StoredNotification | undefined;
  const title = text(data?.title);
  const unread = !!data?.unread || c.seen.has(id);
  const ids = {
    expanded: `${id}-expanded`,
    title: `${id}-title`,
    description: `${id}-description`,
    time: `${id}-time`,
    unread: `${id}-unread`,
  };

  /* ── Expansion: register how it's owned, so every collapse path in the center can notify the owner ── */
  const controlled = options.expanded !== undefined;
  const onExpandedChange = options.onExpandedChange;
  // No dependency array, on purpose: the registry must always hold THIS render's value and callback (a Map.set).
  React.useLayoutEffect(() => {
    expansion.controls.current.set(id, { controlled, value: options.expanded ?? false, onChange: onExpandedChange });
  });
  React.useLayoutEffect(() => () => void expansion.controls.current.delete(id), [expansion.controls, id]);
  const expanded = options.expanded ?? expansion.expandedSet.has(id);

  // defaultExpanded applies once, on the first effect after mount. No dependency array, on purpose: the ref makes
  // it run once, and it must see the current expansion state. "Once" includes being blocked: in single mode, if
  // another card is already open (the first in list order wins), this card's default is spent, not retried later.
  const defaultApplied = React.useRef(false);
  React.useEffect(() => {
    if (defaultApplied.current || !options.defaultExpanded) return;
    defaultApplied.current = true;
    if (c.expandMode === "single" && items.some((n) => n.id !== id && expansion.isExpanded(n.id))) return;
    expansion.requestExpanded(id, true);
  });

  const toggle = () => expansion.requestExpanded(id, !expansion.isExpanded(id));

  // The expanded region stays mounted while it collapses; the line clamp comes back only after that.
  const expandedRef = React.useRef<HTMLDivElement>(null);
  const expandedMounted = usePresence(expanded, expandedRef);
  const clamped = !expanded && !expandedMounted;
  const [summaryEl, setSummaryEl] = React.useState<HTMLElement | null>(null);
  const truncated = useLineClamp(summaryEl, clamped);
  /** Whether the disclosure button exists. Never changes the card's role (decisions §21). */
  const canExpand = !!data && (!!data.details || !!data.actions?.length || truncated);

  /* ── Swipe and exit ── */
  const cardRef = React.useRef<HTMLLIElement>(null);
  const dismissInfo = dismissal.dismissing.get(id);
  const swipe = useSwipe({
    card: cardRef,
    direction: c.swipeDirection,
    disabled: !!dismissInfo,
    onDismiss: (velocity) => dismissal.dismiss(id, { via: "swipe", velocity }),
  });
  useExit({
    card: cardRef,
    info: dismissInfo,
    direction: c.swipeDirection,
    offset: swipe.offset,
    onDone: () => {
      options.onDismiss?.(); // after the exit, as the API promises
      dismissal.finishDismiss(id);
    },
  });

  const handle = center.store.get(id);
  const runAction = async (action: NotificationActionData) => {
    if (handle) await action.onSelect?.(handle);
    if (action.dismissOnSelect) dismissal.dismiss(id, { via: "action" });
  };

  /* ── Prop getters ── */

  /** Name = the title; description = unread, description, time. Derived from data, not the DOM. */
  const describedBy =
    [unread && ids.unread, data?.description && ids.description, data?.time && ids.time].filter(Boolean).join(" ") ||
    undefined;

  // Development only: a referenced id that doesn't exist (a custom card without <NotificationTitle>, say) gives the
  // card no accessible name, silently. Name the missing part instead. Free in production builds.
  const labelledBy = data?.title != null ? ids.title : undefined;
  React.useEffect(() => {
    if (process.env.NODE_ENV === "production") return;
    const card = summaryEl?.closest("[data-nc-part='notification']");
    if (!card) return;
    const parts: Record<string, string> = {
      [ids.title]: "<NotificationTitle>",
      [ids.description]: "<NotificationDescription>",
      [ids.time]: "<NotificationTime>",
      [ids.unread]: "<Notification> (its unread text)",
    };
    for (const ref of [labelledBy, ...(describedBy?.split(" ") ?? [])]) {
      if (ref && !card.querySelector(`[id="${CSS.escape(ref)}"]`)) {
        console.warn(
          `[notification-center] Card "${id}" references #${ref}, but ${parts[ref] ?? "that part"} isn't rendered inside it. ` +
            "Render the part, or the card's accessible name/description will be missing.",
        );
      }
    }
  }, [summaryEl, labelledBy, describedBy, id, ids.title, ids.description, ids.time, ids.unread]);

  const getItemProps = (props?: Props) =>
    mergeProps(
      {
        ref: cardRef,
        "data-nc-part": "notification",
        "data-state": expanded ? "expanded" : "collapsed",
        "data-unread": unread ? "" : undefined,
        "data-clamped": clamped ? "" : undefined,
        "data-expandable": canExpand ? "" : undefined,
        "data-swiping": swipe.swiping ? "" : undefined,
        "data-dismissing": dismissInfo ? "" : undefined,
        "data-swipe-direction": c.swipeDirection === "none" ? undefined : c.swipeDirection,
        style: { "--nc-index": index } as React.CSSProperties,
        ...swipe.handlers,
      },
      props,
    );

  const summaryRef = React.useCallback(
    (el: HTMLElement | null) => {
      if (el) roving.summaries.current.set(id, el);
      else roving.summaries.current.delete(id);
      setSummaryEl(el);
    },
    [roving.summaries, id],
  );

  /** The card itself: always a focusable article (the roving stop), never a button. */
  const getSummaryProps = (props?: Props) =>
    mergeProps(
      {
        ref: summaryRef,
        role: "article" as const,
        tabIndex: roving.activeId === id ? 0 : -1,
        "aria-labelledby": labelledBy,
        "aria-describedby": describedBy,
        "aria-keyshortcuts": "Delete Backspace",
        "data-nc-part": "summary",
        onFocus: () => roving.setActiveId(id),
        onClick: () => {
          // (The release of a swipe never gets here: useSwipe swallows that click in the capture phase.)
          if (canExpand) toggle();
        },
        onKeyDown: (e: React.KeyboardEvent) => {
          // Keys from anything inside the card (a field, a link) are theirs, never ours.
          if (e.target !== e.currentTarget || isEditable(e.target)) return;
          switch (e.key) {
            case "ArrowDown":
              roving.focusAt(index + 1); // wraps past the last card
              break;
            case "ArrowUp":
              roving.focusAt(index - 1); // wraps past the first card
              break;
            case "Home":
              roving.focusAt(0);
              break;
            case "End":
              roving.focusAt(-1);
              break;
            case "Delete":
            case "Backspace":
              dismissal.dismiss(id, { via: "key" });
              break;
            case "Enter":
            case " ":
              if (!canExpand) return;
              toggle();
              break;
            default:
              return;
          }
          e.preventDefault();
        },
      },
      props,
    );

  /** The disclosure button (chevron). Only rendered when the card can expand. */
  const getToggleProps = (props?: Props) =>
    mergeProps(
      {
        type: "button" as const,
        "aria-expanded": expanded,
        "aria-controls": expanded ? ids.expanded : undefined,
        "aria-label": title ? `${c.labels.expand}: ${title}` : c.labels.expand,
        "data-nc-part": "toggle",
        onClick: (e: React.MouseEvent) => {
          e.stopPropagation(); // don't also hit the summary's click
          toggle();
        },
      },
      props,
    );

  const getExpandedProps = (props?: Props) =>
    mergeProps(
      { ref: expandedRef, id: ids.expanded, "data-nc-part": "expanded", "data-state": expanded ? "open" : "closed" },
      props,
    );

  const getQuickActionProps = (action: NotificationActionData | undefined, props?: Props) =>
    mergeProps(
      {
        type: "button" as const,
        "aria-label": action ? `${action.label}${title ? `: ${title}` : ""}` : undefined,
        "data-nc-part": "quick-action",
        onClick: () => action && runAction(action),
      },
      props,
    );

  const getDismissProps = (props?: Props) =>
    mergeProps(
      {
        type: "button" as const,
        "aria-label": title ? `${c.labels.dismiss}: ${title}` : c.labels.dismiss,
        "data-nc-part": "dismiss",
        onClick: () => dismissal.dismiss(id, { via: "button" }), // onDismiss fires after the exit, not here
      },
      props,
    );

  const getActionProps = (action: NotificationActionData, props?: Props) =>
    mergeProps({ type: "button" as const, "data-nc-part": "action", onClick: () => runAction(action) }, props);

  return {
    data: data as (NotificationData & { id: NotificationId; unread: boolean }) | undefined,
    expanded,
    expandedMounted,
    canExpand,
    unread,
    ids,
    title,
    swiping: swipe.swiping,
    dismissing: !!dismissInfo,
    handle,
    getItemProps,
    getSummaryProps,
    getToggleProps,
    getExpandedProps,
    getQuickActionProps,
    getDismissProps,
    getActionProps,
  };
}

export type ItemState = ReturnType<typeof useNotification>;
