import { type RefObject, useLayoutEffect, useState } from "react";

export function usePresence(open: boolean, ref: RefObject<HTMLElement | null>) {
  const [mounted, setMounted] = useState(open);

  useLayoutEffect(() => {
    if (open) {
      setMounted(true);
      return;
    }
    const panel = ref.current;

    if (!panel) {
      setMounted(false);
      return;
    }

    const done = () => setMounted(false);
    const timer = setTimeout(done, 1000);
    panel.addEventListener("transitionend", done);

    return () => {
      panel.removeEventListener("transitionend", done);
      clearTimeout(timer);
    };
  }, [open, ref]);
  return mounted;
}
