// Read state, the way a notification center wants it: opening clears the badge (everything is marked read in the
// store), but each card keeps its dot until the panel closes, so you can still see what was new when you looked.
import { useEffect, useState } from "react";
import type { Notification, Store } from "../store";

export function useUnread(store: Store, items: readonly Notification[], open: boolean, mounted: boolean) {
  const [seen, setSeen] = useState<ReadonlySet<string>>(() => new Set());

  useEffect(() => {
    if (!open) return;
    // Runs again on every change of `items`: one arriving while the panel is open is marked read with the rest.
    const fresh = items.filter((item) => item.unread);
    if (!fresh.length) return;
    setSeen((prev) => new Set([...prev, ...fresh.map((item) => item.id)]));
    store.markAllRead();
  }, [open, store, items]);

  // The dots go once the panel has fully closed (not while it fades out).
  useEffect(() => {
    if (!mounted) setSeen(new Set());
  }, [mounted]);

  const unread = items.filter((item) => item.unread).length;
  const isUnread = (id: string) => seen.has(id) || !!items.find((item) => item.id === id)?.unread;
  return { unread, isUnread };
}
