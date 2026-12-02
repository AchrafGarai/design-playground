import { useEffect, useMemo, useRef, useState } from "react";
import "./notification-center/tokens.css";
import "./notification-center/styles.css";
import "./shadcn-sample.css";
import { CheckIcon, ReplyIcon, RetryIcon } from "./demo-icons";
import {
  NotificationCenter,
  NotificationClearAll,
  NotificationList,
  NotificationPanel,
  NotificationTrigger,
} from "./notification-center/components/center";
import type { NotificationTheme } from "./notification-center/hooks/use-notification-center";
import { createStore } from "./notification-center/store";
import { samples } from "./samples";

// The demo page: the notification center in the middle, the demo controls at the bottom.
// How it was built, layer by layer: notification-center/ROADMAP.md. The first version is on the
// archive/notification-center-v1 branch.

const icons = { reply: <ReplyIcon />, check: <CheckIcon />, retry: <RetryIcon /> };

export default function Demo() {
  const store = useMemo(() => createStore(samples(icons).slice(0, 4)), []);
  const [theme, setTheme] = useState<NotificationTheme>("default");

  /** The next sample each time (they're varied on purpose), stamped "now". */
  const next = useRef(4);
  const send = () => {
    const pool = samples(icons);
    const pick = pool[next.current % pool.length];
    next.current += 1;
    if (pick) store.notify({ ...pick, time: new Date() });
  };

  // Install = the shadcn registry this site publishes (scripts/build-registry.mjs), built from the current origin.
  const [copied, setCopied] = useState(false);
  useEffect(() => {
    if (!copied) return;
    const t = setTimeout(() => setCopied(false), 2000);
    return () => clearTimeout(t);
  }, [copied]);
  const copyInstall = async () => {
    const command = `npx shadcn@latest add ${window.location.origin}/r/notification-center.json`;
    try {
      await navigator.clipboard.writeText(command);
      setCopied(true);
    } catch {
      window.prompt("Copy the install command:", command); // clipboard blocked: show it to copy by hand
    }
  };

  return (
    // data-shadcn-sample: a stock shadcn theme for the "shadcn" look (shadcn-sample.css); unused by the default one.
    <div className="absolute inset-0 overflow-hidden" data-shadcn-sample="">
      {/* The bell sits above centre so the panel has room to open below it. */}
      <div className="absolute inset-x-0 top-[28%] z-10 flex justify-center">
        <NotificationCenter store={store} theme={theme}>
          <NotificationTrigger />
          <NotificationPanel>
            <header data-nc-part="header">
              <h2>Notifications</h2>
            </header>
            <NotificationList />
            {/* Clear all comes after the list (Tab order and position): it can't be the first thing Enter hits. */}
            <NotificationClearAll />
          </NotificationPanel>
        </NotificationCenter>
      </div>

      {/* The bar spans the width but only its buttons take clicks, so it never blocks a tall panel above it. */}
      <div className="pointer-events-none absolute inset-x-4 bottom-4 flex justify-center">
        <div className="pointer-events-auto flex flex-wrap items-center justify-center gap-1">
          <button type="button" className="chip" onClick={send}>
            Send notification
          </button>
          <button
            type="button"
            className="chip"
            aria-pressed={theme === "shadcn"}
            onClick={() => setTheme((t) => (t === "shadcn" ? "default" : "shadcn"))}
          >
            {theme === "shadcn" ? "Theme: shadcn" : "Theme: portfolio"}
          </button>
          <button type="button" className="chip" onClick={copyInstall}>
            {copied ? "Copied" : "Copy install command"}
          </button>
          <span role="status" className="sr-only">
            {copied ? "Install command copied" : ""}
          </span>
        </div>
      </div>
    </div>
  );
}
