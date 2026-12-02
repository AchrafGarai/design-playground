// A popover's entrance in two beats (decisions §13). Reusable for anything Radix positions and that should
// animate in from where it ended up:
//   placed  — Radix has positioned it (and maybe flipped it to the other side), so the CSS knows which way to enter
//   entered — the entrance has finished playing, so later changes (a new card) don't replay it
// Until `placed`, the content waits hidden with no transition; the stylesheet starts the cascade on data-placed.
import { type RefObject, useEffect, useState } from "react";
import { settled } from "../lib/dom";

/** If Radix never reports placement (an untyped prop that could disappear in an upgrade), never hide things forever. */
const PLACED_FALLBACK_MS = 150;

export function useEntrance(ref: RefObject<HTMLElement | null>, mounted: boolean) {
  const [placed, setPlaced] = useState(false);
  const [entered, setEntered] = useState(false);

  useEffect(() => {
    if (!mounted) {
      setPlaced(false);
      return;
    }
    const timer = setTimeout(() => setPlaced(true), PLACED_FALLBACK_MS);
    return () => clearTimeout(timer);
  }, [mounted]);

  useEffect(() => {
    setEntered(false);
    if (!placed) return;
    const el = ref.current;
    if (!el) return;
    let cancelled = false;
    settled(el).then(() => {
      if (!cancelled) setEntered(true);
    });
    return () => {
      cancelled = true;
    };
  }, [placed, ref]);

  /** Pass to Radix Popover.Content's (untyped) onPlaced. */
  const onPlaced = () => setPlaced(true);
  return { placed, entered, onPlaced };
}
