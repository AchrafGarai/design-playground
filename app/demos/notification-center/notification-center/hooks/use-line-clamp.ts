// Line clamp awareness (decisions §19, §20).
// 1. Truncated text makes a card expandable even with no details, so nothing on screen is ever unreachable.
// 2. Each clamped element gets --nc-full (its unclamped height), so the clamp opens with the expand spring
//    (max-block-size → --nc-full) instead of jumping by whole lines.
import * as React from "react";

const CLAMPED = "[data-nc-part='title'], [data-nc-part='description']";

/** Measures only while the card is collapsed and clamped (expanding removes the clamp). */
export function useLineClamp(summary: HTMLElement | null, measuring: boolean) {
  const [truncated, setTruncated] = React.useState(false);
  React.useLayoutEffect(() => {
    if (!summary || !measuring) return;
    const measure = () => {
      let cut = false;
      for (const el of summary.querySelectorAll<HTMLElement>(CLAMPED)) {
        if (el.scrollHeight > el.clientHeight + 1) cut = true;
        el.style.setProperty("--nc-full", `${el.scrollHeight}px`);
      }
      setTruncated(cut);
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(summary);
    return () => ro.disconnect();
  }, [summary, measuring]);
  return truncated;
}
