// The center's parts: root, bell, badge, panel, list, empty state, clear all.
// Unstyled: each renders data-nc-part + data-* state; the look is styles.css + tokens.css (optional).
import { Popover, Slot } from "radix-ui";
import * as React from "react";
import type {
  NotificationBadgeProps,
  NotificationCenterProps,
  NotificationListProps,
  NotificationPanelProps,
  PartProps as Part,
} from "../api";
import { CenterContext, useCenter } from "../context";
import { useNotificationCenter } from "../hooks/use-notification-center";
import { readPx } from "../lib/dom";
import { DefaultNotification } from "./default-notification";

const visuallyHidden: React.CSSProperties = {
  position: "absolute",
  width: 1,
  height: 1,
  overflow: "hidden",
  clipPath: "inset(50%)",
  whiteSpace: "nowrap",
};

export function NotificationCenter({ children, ...options }: NotificationCenterProps) {
  const state = useNotificationCenter(options);
  const { setOpen } = state;
  const { triggerRef, panelRef, announcement, interactedOutside, ids, labels } = state.internal;

  const onOpenChange = (next: boolean) => {
    // Esc closes → focus back to the bell. Outside click closes → leave focus where the user put it.
    if (!next && !interactedOutside.current && panelRef.current?.contains(document.activeElement)) {
      triggerRef.current?.focus();
    }
    setOpen(next);
  };

  return (
    <CenterContext.Provider value={state}>
      <Popover.Root open={state.open} onOpenChange={onOpenChange} modal={false}>
        {children}
      </Popover.Root>
      <span data-nc-part="announcer" aria-live="polite" style={visuallyHidden}>
        {announcement}
      </span>
      <span id={ids.hint} hidden>
        {labels.keyboardHint}
      </span>
    </CenterContext.Provider>
  );
}

export function NotificationTrigger({ asChild, ...props }: Part<"button">) {
  const { getTriggerProps } = useCenter();
  const Comp = asChild ? Slot.Root : "button";
  return (
    <Popover.Anchor asChild>
      <Comp {...getTriggerProps(props)} />
    </Popover.Anchor>
  );
}

export function NotificationBadge({ asChild, max = 9, ping = true, ...props }: NotificationBadgeProps) {
  const { unread, getBadgeProps } = useCenter();
  if (unread === 0) return null;
  const Comp = asChild ? Slot.Root : "span";
  return <Comp {...getBadgeProps(props, { ping })}>{props.children ?? (unread > max ? `${max}+` : unread)}</Comp>;
}

export function NotificationPanel({
  asChild,
  side = "bottom",
  align = "center",
  sonar = true,
  ...props
}: NotificationPanelProps) {
  const center = useCenter();
  const { mounted, setSonar, setPlaced, panelRef, triggerRef, onEscapeKeyDown, interactedOutside } = center.internal;
  React.useLayoutEffect(() => setSonar(sonar), [sonar, setSonar]);
  // The collision padding is a token; read it once per open in a layout effect (never during render, and the
  // bell exists by then), before Radix positions the panel.
  const [collisionPadding, setCollisionPadding] = React.useState(0);
  React.useLayoutEffect(() => {
    if (mounted) setCollisionPadding(readPx(triggerRef.current, "--nc-collision-padding"));
  }, [mounted, triggerRef]);
  // Fallback if onPlaced never fires (an untyped Radix prop could disappear in an upgrade): never hide cards forever.
  React.useEffect(() => {
    if (!mounted) return;
    const t = setTimeout(() => setPlaced(true), 150);
    return () => clearTimeout(t);
  }, [mounted, setPlaced]);
  if (!mounted) return null;
  const Comp = asChild ? Slot.Root : "div";
  return (
    <Popover.Content
      asChild
      forceMount
      side={side}
      align={align}
      avoidCollisions
      collisionPadding={collisionPadding}
      onOpenAutoFocus={(e) => {
        e.preventDefault();
        panelRef.current?.focus({ preventScroll: true });
      }}
      onCloseAutoFocus={(e) => e.preventDefault()}
      // Radix's PopperContent fires onPlaced once positioned; Popover passes it through but doesn't type it.
      {...({ onPlaced: () => setPlaced(true) } as object)}
      onEscapeKeyDown={onEscapeKeyDown}
      onInteractOutside={(e) => {
        // The bell toggles itself; don't let Radix close-then-reopen on the same click.
        if (triggerRef.current?.contains(e.target as Node)) e.preventDefault();
        else interactedOutside.current = true;
      }}
    >
      <Comp {...center.getPanelProps({ ...props, "data-sonar": sonar ? "" : undefined })} />
    </Popover.Content>
  );
}

export function NotificationList({ children, ...props }: NotificationListProps) {
  const { items, getListProps } = useCenter();
  if (items.length === 0) return null;
  return (
    <ul {...getListProps(props)}>
      {items.map((n) => (
        <React.Fragment key={n.id}>{children ? children(n) : <DefaultNotification id={n.id} />}</React.Fragment>
      ))}
    </ul>
  );
}

export function NotificationEmpty({ asChild, ...props }: Part<"div">) {
  const { items, internal } = useCenter();
  if (items.length) return null;
  const Comp = asChild ? Slot.Root : "div";
  return (
    // role="status": when the last card goes (one by one, not only via Clear all), screen readers hear it.
    <Comp role="status" data-nc-part="empty" {...props}>
      {props.children ?? internal.labels.empty}
    </Comp>
  );
}

export function NotificationDismissAll({ asChild, ...props }: Part<"button">) {
  const { items, getDismissAllProps, internal } = useCenter();
  if (!items.length) return null;
  const Comp = asChild ? Slot.Root : "button";
  return <Comp {...getDismissAllProps(props)}>{props.children ?? internal.labels.dismissAll}</Comp>;
}
