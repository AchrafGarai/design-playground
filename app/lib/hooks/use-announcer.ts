// A polite live region's text, for anything that arrives in a list (decisions §11, §21). Reusable: give it the
// list and how to word one arrival or several; `say` announces anything else ("All notifications cleared").
// Only arrivals are announced, never card contents, so expanding a card never repeats anything.
import { useCallback, useEffect, useRef, useState } from "react";

/** The region is emptied first, then filled: screen readers ignore an update to the same string. */
const ANNOUNCE_DELAY_MS = 50;

export function useAnnouncer<T extends { id: string }>(
  items: readonly T[],
  word: { one: (item: T) => string; many: (count: number) => string },
) {
  const [announcement, setAnnouncement] = useState("");
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  // Arrivals inside one window are coalesced ("3 new notifications"), never dropped.
  const pending = useRef<{ count: number; first?: T }>({ count: 0 });

  const say = useCallback((message: () => string) => {
    setAnnouncement("");
    clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      setAnnouncement(message());
      pending.current = { count: 0 };
    }, ANNOUNCE_DELAY_MS);
  }, []);
  useEffect(() => () => clearTimeout(timer.current), []);

  // Compare ids, not lengths: one arriving while another leaves is still an arrival.
  const known = useRef<Set<string> | null>(null);
  const latest = useRef(word);
  latest.current = word;
  useEffect(() => {
    if (known.current) {
      const fresh = items.filter((item) => !known.current?.has(item.id));
      if (fresh.length) {
        pending.current = { count: pending.current.count + fresh.length, first: pending.current.first ?? fresh[0] };
        say(() => {
          const { count, first } = pending.current;
          return count === 1 && first ? latest.current.one(first) : latest.current.many(count);
        });
      }
    }
    known.current = new Set(items.map((item) => item.id));
  }, [items, say]);

  return { announcement, say };
}
