// Line clamp awareness (decisions §19, §20). Reusable: any container with clamped text inside.
// 1. Reports whether anything is cut off, so the UI can offer a way to read it (a card becomes expandable).
// 2. Each clamped element gets its unclamped height in a custom property (`fullHeight`), so CSS can open the clamp
//    with a spring (max-block-size → that height) instead of jumping by whole lines.
import * as React from "react";

export interface LineClampOptions {
  /** The clamped elements inside the container. */
  selector: string;
  /** Custom property that receives each element's unclamped height, e.g. "--nc-full". */
  fullHeight?: string;
}

/** Measures only while `measuring` (typically: while collapsed and clamped; expanding removes the clamp). */
export function useLineClamp(
  container: HTMLElement | null,
  measuring: boolean,
  { selector, fullHeight }: LineClampOptions,
) {
  const [truncated, setTruncated] = React.useState(false);
  React.useLayoutEffect(() => {
    if (!container || !measuring) return;
    const measure = () => {
      let cut = false;
      for (const el of container.querySelectorAll<HTMLElement>(selector)) {
        if (el.scrollHeight > el.clientHeight + 1) cut = true;
        if (fullHeight) el.style.setProperty(fullHeight, `${el.scrollHeight}px`);
      }
      setTruncated(cut);
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(container);
    return () => ro.disconnect();
  }, [container, measuring, selector, fullHeight]);
  return truncated;
}
