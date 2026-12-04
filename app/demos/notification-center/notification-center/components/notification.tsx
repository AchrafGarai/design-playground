// ONE CARD (layer 1)
// Everything it knows comes from useNotification(id); this file only lays the parts out.
// DOM order = Tab order: card → quick action → chevron → X (top right) → expanded actions.
import { Avatar } from "radix-ui";
import type { MouseEvent, ReactNode } from "react";
import { useNow } from "~/lib/hooks/use-now";
import { useNotification } from "../hooks/use-notification";
import { ChevronIcon, XIcon } from "../icons";
import { Button } from "../ui/button";

/** One card in the list. Renders nothing once its notification is gone. */
export function NotificationCard({ id }: { id: string }) {
  const card = useNotification(id);
  if (!card.data) return null;
  const { data } = card;

  // A click anywhere on an expandable card toggles it; its own controls (and links in the details) don't.
  const onClick = (e: MouseEvent<HTMLElement>) => {
    if ((e.target as HTMLElement).closest("button, a, [data-nc-part='expanded']")) return;
    card.toggle();
  };

  return (
    <li data-nc-part="notification" {...card.itemProps} onKeyDown={card.onKeyDown} onClick={onClick}>
      <NotificationAvatar avatar={data.avatar} label={data.source ?? data.title} />
      <div data-nc-part="body">
        <div data-nc-part="summary" ref={card.setContentEl}>
          <span data-nc-part="heading">
            <span data-nc-part="title" id={card.ids.title}>
              {data.title}
            </span>
            {data.time && <NotificationTime id={card.ids.time} time={data.time} />}
          </span>
          {data.description && (
            <span data-nc-part="description" id={card.ids.description}>
              {data.description}
            </span>
          )}
        </div>

        <div data-nc-part="side">
          {data.quickAction && (
            <button
              type="button"
              data-nc-part="quick-action"
              aria-label={data.quickAction.label}
              onClick={() => data.quickAction && card.select(data.quickAction)}
            >
              {data.quickAction.icon ?? data.quickAction.label}
            </button>
          )}
          {card.canExpand && (
            <button
              type="button"
              data-nc-part="toggle"
              onClick={card.toggle}
              aria-label={card.labels.expand}
              aria-expanded={card.expanded}
            >
              <ChevronIcon />
            </button>
          )}
        </div>
        <button type="button" data-nc-part="dismiss" onClick={card.dismiss} aria-label={card.labels.dismiss}>
          <XIcon />
        </button>

        {card.expandedMounted && (data.details || !!data.actions?.length) && (
          <div data-nc-part="expanded" data-state={card.expanded ? "open" : "closed"} ref={card.expandedRef}>
            {/* The middle box clips (revealed, never squashed); the inner one carries the spacing, so closed = 0px. */}
            <div data-nc-part="expanded-inner">
              <div data-nc-part="expanded-content">
                {data.details && <div data-nc-part="details">{data.details}</div>}
                {!!data.actions?.length && (
                  // biome-ignore lint/a11y/useSemanticElements: a row of buttons, not form fields (no <fieldset>)
                  <div role="group" aria-label={card.labels.actions} data-nc-part="actions">
                    {data.actions.map((action) => (
                      <Button
                        key={action.label}
                        variant={action.variant ?? "ghost"}
                        onClick={() => card.select(action)}
                      >
                        {action.icon}
                        {action.label}
                      </Button>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </li>
  );
}

/** Initials for a missing or failed image: "Lena Ortiz" → "LO", "GitHub" → "G". */
const initials = (label: string) =>
  label
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word[0]?.toUpperCase())
    .join("");

/** Radix Avatar: the image only shows once it has loaded, so a slow or broken one never flashes. Decorative unless
 *  it has alt text (the title already names the card). */
function NotificationAvatar({
  avatar,
  label,
}: {
  avatar?: { src?: string; alt?: string; fallback?: ReactNode };
  label: string;
}) {
  return (
    <Avatar.Root data-nc-part="avatar" aria-hidden={avatar?.alt ? undefined : true}>
      {avatar?.src && <Avatar.Image src={avatar.src} alt={avatar.alt ?? ""} />}
      <Avatar.Fallback data-nc-part="avatar-fallback">{avatar?.fallback ?? initials(label)}</Avatar.Fallback>
    </Avatar.Root>
  );
}

const rtf = typeof Intl !== "undefined" ? new Intl.RelativeTimeFormat(undefined, { numeric: "auto" }) : null;
/** "now", "2 minutes ago", "3 hours ago", "yesterday". */
function relative(date: Date, now: number) {
  const s = Math.round((date.getTime() - now) / 1000);
  const abs = Math.abs(s);
  if (!rtf) return date.toLocaleString();
  if (abs < 60) return rtf.format(0, "second");
  if (abs < 3600) return rtf.format(Math.round(s / 60), "minute");
  if (abs < 86400) return rtf.format(Math.round(s / 3600), "hour");
  return rtf.format(Math.round(s / 86400), "day");
}

/** Relative time on one shared clock (useNow), with the exact time in dateTime and on hover. */
function NotificationTime({ id, time }: { id: string; time: Date }) {
  const now = useNow();
  return (
    <time data-nc-part="time" id={id} dateTime={time.toISOString()} title={time.toLocaleString()}>
      {relative(time, now)}
    </time>
  );
}
