// Keeps something mounted while it animates out. Reusable: the panel's fade-out, the expanded card's collapse.
// `mounted` turns true as soon as `open` does, and false only once the element's own exit transition has ended
// (or after a timeout, if it never fires: no transition, reduced motion, a property that didn't change).
import { type RefObject, useLayoutEffect, useState } from "react";

/** Never keep a closed thing mounted longer than this, even if its transitionend never comes. */
const FALLBACK_MS = 1000;

export function usePresence(open: boolean, ref: RefObject<HTMLElement | null>) {
  const [mounted, setMounted] = useState(open);

  useLayoutEffect(() => {
    if (open) {
      setMounted(true);
      return;
    }
    const el = ref.current;

    if (!el) {
      setMounted(false);
      return;
    }

    // transitionend bubbles: a hover fade on a child must not count as the element's own exit.
    const done = (e?: TransitionEvent) => {
      if (e && e.target !== el) return;
      setMounted(false);
    };
    const timer = setTimeout(done, FALLBACK_MS);
    el.addEventListener("transitionend", done);

    return () => {
      el.removeEventListener("transitionend", done);
      clearTimeout(timer);
    };
  }, [open, ref]);
  return mounted;
}
