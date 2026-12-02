import { useMemo } from "react";
import "./notification-center/tokens.css";
import "./notification-center/styles.css";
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

// The demo page: your notification center in the middle, "Send notification" at the bottom.
// Rebuilding layer by layer: see notification-center/ROADMAP.md. The previous version is on the
// archive/notification-center-v1 branch.

const icons = { reply: <ReplyIcon />, check: <CheckIcon />, retry: <RetryIcon /> };

export default function Demo() {
  const store = useMemo(() => createStore(samples(icons).slice(0, 4)), []);

  /** A random sample each time. Layer 1 only takes the title; pass more fields as your store learns them. */
  const send = () => {
    const pool = samples(icons);
    const pick = pool[Math.floor(Math.random() * pool.length)];
    if (pick) store.notify({ title: pick.title, description: pick.description });
  };

  return (
    <div className="absolute inset-0 overflow-hidden">
      {/* The bell sits above centre so the panel has room to open below it. */}
      <div className="absolute inset-x-0 top-[28%] z-10 flex justify-center">
        <NotificationCenter store={store}>
          <NotificationTrigger />
          <NotificationPanel>
            <h2>Notifications</h2>
            <NotificationList />
            <NotificationClearAll />
          </NotificationPanel>
        </NotificationCenter>
      </div>

      {/* The bar spans the width but only its button takes clicks, so it never blocks a tall panel above it. */}
      <div className="pointer-events-none absolute inset-x-4 bottom-4 flex justify-center">
        <button type="button" className="chip pointer-events-auto" onClick={send}>
          Send notification
        </button>
      </div>
    </div>
  );
}
