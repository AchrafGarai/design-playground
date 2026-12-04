// Arrow keys move focus through a list, Home and End jump; only the active item is in the tab order (roving
// tabindex). Reusable for any list or toolbar: spread getContainerProps() on the list, getItemProps(id) on each item.
import { type KeyboardEvent, useRef, useState } from "react";

export function useRovingFocus(ids: string[]) {
  const [activeId, setActiveId] = useState<string | null>(null);
  const refs = useRef(new Map<string, HTMLElement>());

  // If the active item was removed, act as if nothing is active.
  const active = activeId !== null && ids.includes(activeId) ? activeId : null;

  const focus = (id: string) => {
    setActiveId(id);
    const el = refs.current.get(id);
    el?.focus();
    el?.scrollIntoView({ block: "nearest" });
  };

  const move = (dir: 1 | -1) => {
    if (active === null) {
      const first = dir === 1 ? ids[0] : ids[ids.length - 1];
      if (first) focus(first);
      return;
    }
    let next = ids.indexOf(active) + dir;
    if (next < 0) next = ids.length - 1;
    else if (next >= ids.length) next = 0;
    const target = ids[next];
    if (target) focus(target);
  };

  const getContainerProps = () => ({
    onKeyDown: (e: KeyboardEvent) => {
      if (e.key === "ArrowDown") {
        e.preventDefault();
        move(1);
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        move(-1);
      } else if (e.key === "Home" || e.key === "End") {
        const target = e.key === "Home" ? ids[0] : ids[ids.length - 1];
        if (!target) return;
        e.preventDefault();
        focus(target);
      }
    },
  });

  const getItemProps = (id: string) => ({
    ref: (el: HTMLElement | null) => {
      if (el) refs.current.set(id, el);
      else refs.current.delete(id);
    },
    tabIndex: id === (active ?? ids[0]) ? 0 : -1,
    onFocus: () => setActiveId(id),
  });

  return { activeId: active, focus, move, getContainerProps, getItemProps };
}
