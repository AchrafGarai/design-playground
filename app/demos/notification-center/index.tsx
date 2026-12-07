import { useMemo, useRef } from "react";
import "./notification-center/tokens.css";
import "./notification-center/styles.css";
import { InstallCommand } from "~/design-system";
import { CheckIcon, ReplyIcon, RetryIcon } from "./demo-icons";
import {
  NotificationCenter,
  NotificationClearAll,
  NotificationList,
  NotificationPanel,
  NotificationTrigger,
} from "./notification-center/components/center";
import { createStore } from "./notification-center/store";
import { samples } from "./samples";

// The demo page: the notification center in the middle (the default portfolio theme), "Send notification" and the
// install command at the bottom. How it was built, layer by layer: notification-center/ROADMAP.md. The first
// version is on the archive/notification-center-v1 branch.

const icons = { reply: <ReplyIcon />, check: <CheckIcon />, retry: <RetryIcon /> };

export default function Demo() {
  const store = useMemo(() => createStore(samples(icons).slice(0, 4)), []);

  /** The next sample each time (they're varied on purpose), stamped "now". */
  const next = useRef(4);
  const send = () => {
    const pool = samples(icons);
    const pick = pool[next.current % pool.length];
    next.current += 1;
    if (pick) store.notify({ ...pick, time: new Date() });
  };

  return (
    <div className="absolute inset-0 overflow-hidden">
      {/* The bell sits above centre so the panel has room to open below it. */}
      <div className="absolute inset-x-0 top-[28%] z-10 flex justify-center">
        <NotificationCenter store={store}>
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

      {/* The bar spans the width but only its controls take clicks, so it never blocks a tall panel above it. */}
      <div className="pointer-events-none absolute inset-x-4 bottom-4 flex justify-center">
        <div className="pointer-events-auto flex flex-col items-center gap-2.5">
          <button type="button" className="chip" onClick={send}>
            Send notification
          </button>
          <InstallCommand name="notification-center" />
        </div>
      </div>
    </div>
  );
}
