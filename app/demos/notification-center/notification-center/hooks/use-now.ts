// One clock for every relative time ("2 minutes ago") in the panel (decisions §25).
// A single interval, running only while something is subscribed (i.e. while the panel is open and has times),
// plus a refresh when the tab comes back: background tabs throttle timers, so the list would be stale on return.
import * as React from "react";

/** Relative times only change at minute granularity; 30s keeps them at most half a minute late. */
const TICK_MS = 30_000;

let now = Date.now();
const listeners = new Set<() => void>();
let timer: ReturnType<typeof setInterval> | undefined;

const tick = () => {
  now = Date.now();
  for (const l of listeners) l();
};
const onVisible = () => {
  if (document.visibilityState === "visible") tick();
};

function subscribe(listener: () => void) {
  listeners.add(listener);
  if (listeners.size === 1) {
    now = Date.now();
    timer = setInterval(tick, TICK_MS);
    document.addEventListener("visibilitychange", onVisible);
  }
  return () => {
    listeners.delete(listener);
    if (listeners.size === 0) {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisible);
    }
  };
}

const getNow = () => now;

/** The current time, re-rendering subscribers every 30s and when the tab becomes visible again. */
export function useNow() {
  return React.useSyncExternalStore(subscribe, getNow, getNow);
}
