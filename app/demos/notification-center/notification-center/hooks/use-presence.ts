// Keeps something mounted while it animates out, so reversing mid-flight retargets instead of restarting.
// Used by the panel (open/close) and a card's expanded region (expand/collapse).
import * as React from "react";
import { settled } from "../lib/dom";

/** @returns whether to render: true while `present`, and until `ref`'s exit transitions have settled after it. */
export function usePresence(present: boolean, ref: React.RefObject<Element | null>) {
  const [mounted, setMounted] = React.useState(present);
  const presentNow = React.useRef(present);
  presentNow.current = present;
  React.useEffect(() => {
    if (present) {
      setMounted(true);
      return;
    }
    const el = ref.current;
    if (!el) {
      setMounted(false);
      return;
    }
    let cancelled = false;
    settled(el).then(() => {
      if (!cancelled && !presentNow.current) setMounted(false);
    });
    return () => {
      cancelled = true;
    };
  }, [present, ref]);
  return mounted;
}
