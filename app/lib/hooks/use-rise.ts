// Counts the times a number goes up: a key that changes on every rise. Reusable for any one-shot "something new"
// effect (the badge's ping, a bump on a counter). Re-key the element with it and a CSS animation replays.
// 0 until the first rise, so nothing plays on mount.
import { useEffect, useRef, useState } from "react";

export function useRise(value: number, enabled = true) {
  const [rises, setRises] = useState(0);
  const previous = useRef(value);
  useEffect(() => {
    if (enabled && value > previous.current) setRises((n) => n + 1);
    previous.current = value;
  }, [value, enabled]);
  return rises;
}
