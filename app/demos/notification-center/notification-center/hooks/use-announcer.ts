// The live region (decisions §11, §21). One polite region per center: arrivals and "cleared" are announced here,
// never the card contents, so expanding never repeats anything.
import * as React from "react";
import type { NotificationData, NotificationId, NotificationLabels } from "../api";

/** The region is emptied first, then filled: screen readers ignore an update to the same string. 50ms is enough
 *  for the empty state to be committed first (not yet verified with VoiceOver). */
const ANNOUNCE_DELAY_MS = 50;

export function useAnnouncer(
  items: readonly (NotificationData & { id: NotificationId })[],
  labels: Pick<NotificationLabels, "announce" | "announceMany">,
) {
  const [announcement, setAnnouncement] = React.useState("");
  const timer = React.useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const pending = React.useRef<{ count: number; first?: NotificationData }>({ count: 0 });

  const say = React.useCallback((message: () => string) => {
    setAnnouncement("");
    clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      setAnnouncement(message());
      pending.current = { count: 0 };
    }, ANNOUNCE_DELAY_MS);
  }, []);
  React.useEffect(() => () => clearTimeout(timer.current), []);

  // Arrivals: one → "New from X: title"; several inside the window → "n new notifications" (coalesced, not dropped).
  const known = React.useRef<Set<NotificationId> | null>(null);
  const { announce, announceMany } = labels;
  React.useEffect(() => {
    const ids = new Set(items.map((n) => n.id));
    if (known.current) {
      const fresh = items.filter((n) => !known.current?.has(n.id));
      if (fresh.length) {
        pending.current = { count: pending.current.count + fresh.length, first: pending.current.first ?? fresh[0] };
        say(() => {
          const { count, first } = pending.current;
          return count === 1 && first ? announce(first) : announceMany(count);
        });
      }
    }
    known.current = ids;
  }, [items, say, announce, announceMany]);

  return { announcement, say };
}
