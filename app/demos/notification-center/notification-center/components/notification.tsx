// The parts of one card: root, avatar, title, description, time, summary (the focusable article), disclosure
// toggle, expanded region, quick action, actions, dismiss.
import { Avatar, Slot } from "radix-ui";
import * as React from "react";
import type { NotificationActionData, PartProps as Part, UseNotificationOptions } from "../api";
import { ItemContext, useCenter, useItem } from "../context";
import { useNotification } from "../hooks/use-notification";
import { useNow } from "../hooks/use-now";
import { ChevronIcon, XIcon } from "../icons";
import { Button } from "../ui/button";

export function Notification({
  asChild,
  id,
  expanded,
  defaultExpanded,
  onExpandedChange,
  onDismiss,
  ...props
}: Part<"li"> & UseNotificationOptions) {
  const state = useNotification({ id, expanded, defaultExpanded, onExpandedChange, onDismiss });
  const { labels } = useCenter().internal;
  if (!state.data) return null;
  const Comp = asChild ? Slot.Root : "li";
  return (
    <ItemContext.Provider value={state}>
      <Comp {...state.getItemProps(props)}>
        {props.children}
        {/* Unread is otherwise only a dot: screen readers get it as part of the card's description. */}
        {state.unread && (
          <span id={state.ids.unread} hidden>
            {labels.unread}
          </span>
        )}
      </Comp>
    </ItemContext.Provider>
  );
}

const initials = (s: string) =>
  s
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() ?? "")
    .join("");

export function NotificationAvatar({ asChild, ...props }: Part<"span">) {
  const { data } = useItem();
  const avatar = data?.avatar;
  const label = typeof data?.source === "string" ? data.source : typeof data?.title === "string" ? data.title : "";
  return (
    <Avatar.Root asChild={asChild} data-nc-part="avatar" aria-hidden={avatar?.alt ? undefined : true} {...props}>
      {props.children ?? (
        <>
          {avatar?.src && <Avatar.Image src={avatar.src} alt={avatar.alt ?? ""} />}
          <Avatar.Fallback aria-hidden>{avatar?.fallback ?? initials(label)}</Avatar.Fallback>
        </>
      )}
    </Avatar.Root>
  );
}

/** A span, so it fits inside any layout (the default card puts it in a flex row with the time). */
export function NotificationTitle({ asChild, ...props }: Part<"span">) {
  const { data, ids } = useItem();
  const Comp = asChild ? Slot.Root : "span";
  return (
    <Comp data-nc-part="title" id={ids.title} {...props}>
      {props.children ?? data?.title}
    </Comp>
  );
}

export function NotificationDescription({ asChild, ...props }: Part<"span">) {
  const { data, ids } = useItem();
  if (!data?.description && !props.children) return null;
  const Comp = asChild ? Slot.Root : "span";
  return (
    <Comp data-nc-part="description" id={ids.description} {...props}>
      {props.children ?? data?.description}
    </Comp>
  );
}

const rtf = typeof Intl !== "undefined" ? new Intl.RelativeTimeFormat(undefined, { numeric: "auto" }) : null;
function relative(date: Date, now: number) {
  const s = Math.round((date.getTime() - now) / 1000);
  const abs = Math.abs(s);
  if (!rtf) return date.toLocaleString();
  if (abs < 60) return rtf.format(0, "second");
  if (abs < 3600) return rtf.format(Math.round(s / 60), "minute");
  if (abs < 86400) return rtf.format(Math.round(s / 3600), "hour");
  return rtf.format(Math.round(s / 86400), "day");
}

export function NotificationTime({ asChild, ...props }: Part<"time">) {
  const { data, ids } = useItem();
  const now = useNow(); // shared ticker: "2 minutes ago" stays true while the panel is open
  if (!data?.time) return null;
  const Comp = asChild ? Slot.Root : "time";
  return (
    <Comp
      data-nc-part="time"
      id={ids.time}
      dateTime={data.time.toISOString()}
      title={data.time.toLocaleString()}
      {...props}
    >
      {props.children ?? relative(data.time, now)}
    </Comp>
  );
}

/** The card's focusable body (title, time, description): always role="article", the arrow-key stop. */
export function NotificationSummary({ asChild, ...props }: Part<"div">) {
  const { getSummaryProps } = useItem();
  const Comp = asChild ? Slot.Root : "div";
  return <Comp {...getSummaryProps(props)} />;
}

/** The disclosure button (chevron). Renders only when there is something to expand. */
export function NotificationToggle({ asChild, ...props }: Part<"button">) {
  const { getToggleProps, canExpand } = useItem();
  if (!canExpand) return null;
  const Comp = asChild ? Slot.Root : "button";
  return <Comp {...getToggleProps(props)}>{props.children ?? <ChevronIcon />}</Comp>;
}

export function NotificationExpanded({ asChild, ...props }: Part<"div">) {
  const { expandedMounted, data, getExpandedProps } = useItem();
  if (!expandedMounted) return null;
  if (asChild) return <Slot.Root {...getExpandedProps(props)} />;
  // Outer: a one-row grid animating 0fr ↔ 1fr (the content's own height, no measuring). Inner: clips the content,
  // so it is revealed, never stretched or squashed.
  return (
    <div {...getExpandedProps(props)}>
      <div data-nc-part="expanded-inner">
        {/* Padding lives on this child: the clipping box above must be able to shrink to exactly 0px. */}
        <div data-nc-part="expanded-content">
          {props.children ?? (
            <>
              {data?.details && <div data-nc-part="details">{data.details}</div>}
              <NotificationActions />
            </>
          )}
        </div>
      </div>
    </div>
  );
}

export function NotificationQuickAction({
  asChild,
  action,
  ...props
}: Part<"button"> & { action?: NotificationActionData }) {
  const { data, getQuickActionProps } = useItem();
  const a = action ?? data?.quickAction;
  if (!a) return null;
  const Comp = asChild ? Slot.Root : "button";
  return <Comp {...getQuickActionProps(a, props)}>{props.children ?? a.icon ?? a.label}</Comp>;
}

export function NotificationActions({ asChild, ...props }: Part<"div">) {
  const { data, title, getActionProps } = useItem();
  const { labels } = useCenter().internal;
  const actions = data?.actions ?? [];
  if (!actions.length && !props.children) return null;
  const Comp = asChild ? Slot.Root : "div";
  return (
    <Comp role="group" aria-label={labels.actions(title)} data-nc-part="actions" {...props}>
      {props.children ??
        actions.map((a) => (
          <Button key={a.label} variant={a.variant ?? "ghost"} {...getActionProps(a)}>
            {a.icon}
            {a.label}
          </Button>
        ))}
    </Comp>
  );
}

export function NotificationDismiss({ asChild, ...props }: Part<"button">) {
  const { getDismissProps } = useItem();
  const Comp = asChild ? Slot.Root : "button";
  return <Comp {...getDismissProps(props)}>{props.children ?? <XIcon />}</Comp>;
}
