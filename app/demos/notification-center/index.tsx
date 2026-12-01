import { type KeyboardEvent, useEffect, useMemo, useRef, useState } from "react";
import "./notification-center/tokens.css";
import "./notification-center/styles.css";
import "./notification-center-learn/6-styles.css";
import { BellIcon, CheckIcon, ReplyIcon, RetryIcon } from "./demo-icons";
import {
  createNotificationStore,
  NotificationBadge,
  NotificationCenter,
  NotificationDismissAll,
  NotificationEmpty,
  NotificationList,
  NotificationPanel,
  NotificationTrigger,
} from "./notification-center";
import { Button } from "./notification-center/ui/button";
import { createStore, type NewNotification, type Store } from "./notification-center-learn/1-store";
import {
  LearnBell,
  LearnCenter,
  LearnClearAll,
  LearnEmpty,
  LearnList,
  LearnPanel,
} from "./notification-center-learn/5-components";
import { samples } from "./samples";

// The demo: two tabs. Component = one ghost bell in the middle, with "Send notification" and the install command
// at the bottom. Learn = the small, commented learning version, same samples.

const icons = { reply: <ReplyIcon />, check: <CheckIcon />, retry: <RetryIcon /> };

const TABS = [
  { id: "component", label: "Component" },
  { id: "learn", label: "Learn" },
] as const;
type TabId = (typeof TABS)[number]["id"];

/** The real samples, reduced to what the learning version knows (text only, avatar URL). */
function learnSamples(): NewNotification[] {
  return samples(icons).map((s) => ({
    title: typeof s.title === "string" ? s.title : "",
    description: typeof s.description === "string" ? s.description : undefined,
    details: s.details,
    avatar: s.avatar?.src,
  }));
}

export default function Demo() {
  // Both stores live here, so switching tabs keeps each one's notifications.
  const store = useMemo(() => createNotificationStore({ initial: samples(icons).slice(0, 4) }), []);
  const learnStore = useMemo(() => createStore(learnSamples().slice(0, 4)), []);
  const [tab, setTab] = useState<TabId>("component");
  const tabRefs = useRef(new Map<TabId, HTMLButtonElement>());

  // Tabs pattern: arrows move between tabs (and select them), only the selected tab is in the Tab order.
  const onTabKeyDown = (e: KeyboardEvent) => {
    const i = TABS.findIndex((t) => t.id === tab);
    const step = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
    if (!step) return;
    e.preventDefault();
    const nextTab = TABS[(i + step + TABS.length) % TABS.length];
    if (!nextTab) return;
    setTab(nextTab.id);
    tabRefs.current.get(nextTab.id)?.focus();
  };

  return (
    <div className="absolute inset-0 overflow-hidden">
      <div className="absolute inset-x-0 top-12 z-20 flex justify-center">
        <div role="tablist" aria-label="View" className="flex gap-1" onKeyDown={onTabKeyDown}>
          {TABS.map((t) => (
            <button
              key={t.id}
              ref={(el) => {
                if (el) tabRefs.current.set(t.id, el);
              }}
              type="button"
              role="tab"
              id={`nc-tab-${t.id}`}
              aria-selected={tab === t.id}
              aria-controls="nc-tabpanel"
              tabIndex={tab === t.id ? 0 : -1}
              className={tab === t.id ? "chip chip-outline" : "chip"}
              onClick={() => setTab(t.id)}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>
      <div role="tabpanel" id="nc-tabpanel" aria-labelledby={`nc-tab-${tab}`} className="absolute inset-0">
        {tab === "component" && <ComponentView store={store} />}
        {tab === "learn" && <LearnView store={learnStore} />}
      </div>
    </div>
  );
}

function ComponentView({ store }: { store: ReturnType<typeof createNotificationStore> }) {
  const next = useRef(4);

  // Install = the shadcn registry this site publishes (scripts/build-registry.mjs). Built from the current origin, so
  // it's right on any deploy.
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

  const send = () => {
    const pool = samples(icons);
    const data = pool[next.current % pool.length];
    next.current += 1;
    if (data) store.notify({ ...data, id: undefined, time: new Date() });
  };

  return (
    <div className="absolute inset-0 overflow-hidden">
      {/* The bell sits above centre so the panel has room to open below it. */}
      <div className="absolute inset-x-0 top-[28%] z-10 flex justify-center">
        <NotificationCenter store={store}>
          <NotificationTrigger asChild>
            <Button variant="ghost" size="icon">
              <BellIcon />
              <NotificationBadge />
            </Button>
          </NotificationTrigger>
          <NotificationPanel align="center">
            <header className="flex items-center justify-between px-(--nc-header-pad-inline) py-(--nc-header-pad-block)">
              <h2 className="text-(length:--nc-title-size) font-(--nc-title-weight) text-(--nc-title)">
                Notifications
              </h2>
            </header>
            <NotificationList />
            <NotificationEmpty>You're all caught up</NotificationEmpty>
            {/* Clear all comes after the list (Tab order and position): it can't be the first thing Enter hits. */}
            <footer className="flex justify-end empty:hidden px-(--nc-header-pad-inline) py-(--nc-header-pad-block)">
              <NotificationDismissAll />
            </footer>
          </NotificationPanel>
        </NotificationCenter>
      </div>

      {/* The bar spans the width but only its button takes clicks, so it never blocks a tall panel above it. */}
      <div className="pointer-events-none absolute inset-x-4 bottom-4 flex justify-center">
        <div className="pointer-events-auto flex items-center justify-center gap-1">
          <button type="button" className="chip" onClick={send}>
            Send notification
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

/** The learning version (notification-center-learn/): same layout, its own store. */
function LearnView({ store }: { store: Store }) {
  const next = useRef(4);
  const send = () => {
    const pool = learnSamples();
    const data = pool[next.current % pool.length];
    next.current += 1;
    if (data) store.notify(data);
  };
  return (
    <div className="absolute inset-0 overflow-hidden">
      <div className="absolute inset-x-0 top-[28%] z-10 flex justify-center">
        <LearnCenter store={store}>
          <LearnBell />
          <LearnPanel>
            <header data-learn="header">
              <h2 data-learn="heading">Notifications</h2>
            </header>
            <LearnList />
            <LearnEmpty />
            <footer data-learn="footer">
              <LearnClearAll />
            </footer>
          </LearnPanel>
        </LearnCenter>
      </div>
      <div className="pointer-events-none absolute inset-x-4 bottom-4 flex justify-center">
        <button type="button" className="chip pointer-events-auto" onClick={send}>
          Send notification
        </button>
      </div>
    </div>
  );
}
