// Sample notifications for the demo: varied on purpose (long text, no description, no actions, emoji avatar).
import type * as React from "react";
import { appAvatar, personAvatar } from "./avatars";

/** Everything a sample can carry. Layer 1 only uses `title`; later layers can read the rest. */
export type SampleNotification = {
  title: string;
  description?: string;
  details?: React.ReactNode;
  avatar?: { src: string; alt: string };
  source?: string;
  time?: Date;
  quickAction?: SampleAction;
  actions?: SampleAction[];
};

type SampleAction = {
  label: string;
  icon?: React.ReactNode;
  variant?: "default" | "ghost" | "danger";
  dismissOnSelect?: boolean;
};

const ago = (minutes: number) => new Date(Date.now() - minutes * 60_000);

export function samples(icons: { reply: React.ReactNode; check: React.ReactNode; retry: React.ReactNode }) {
  const list: SampleNotification[] = [
    {
      source: "Lena Ortiz",
      avatar: personAvatar("Lena Ortiz"),
      title: "Lena Ortiz",
      description: "Can you look at the onboarding flow before Thursday? I left comments on the second screen.",
      details: <p>Mostly about the empty state and the copy on the permissions step. No rush on the illustrations.</p>,
      time: ago(2),
      quickAction: { label: "Reply", icon: icons.reply },
      actions: [{ label: "Reply", variant: "default" }, { label: "Mark as read" }],
    },
    {
      source: "GitHub",
      avatar: appAvatar("GitHub"),
      title: "Build failed on main",
      description: "playground · 2 tests failing in isolation.test.ts",
      details: (
        <ul>
          <li>notification-center keeps its styles scoped</li>
          <li>shell bundle stays under budget</li>
        </ul>
      ),
      time: ago(14),
      quickAction: { label: "Retry", icon: icons.retry },
      actions: [{ label: "Retry", variant: "default" }, { label: "View logs" }],
    },
    {
      source: "Calendar",
      avatar: appAvatar("Calendar"),
      title: "Design review in 10 minutes",
      description: "Room 4 · Notification center API",
      time: ago(30),
      quickAction: { label: "Accept", icon: icons.check, dismissOnSelect: true },
      actions: [{ label: "Join", variant: "default" }, { label: "Snooze" }, { label: "Decline", variant: "danger" }],
    },
    {
      source: "Cloudflare",
      avatar: appAvatar("Cloudflare"),
      title: "Deploy finished",
      time: ago(65),
    },
    {
      source: "Figma",
      avatar: personAvatar("Sam"),
      title: "Sam mentioned you in Notification center — motion spec, frame “Expanded card, terminal theme”",
      description: "“Does the chevron rotate with the expand spring or the fade? Both feel off at 0.7× speed.”",
      details: <p>Reply in Figma to keep the thread in one place.</p>,
      time: ago(3),
      actions: [{ label: "Open in Figma", variant: "default" }],
    },
    {
      source: "Maya Chen",
      avatar: personAvatar("Maya Chen"),
      title: "Maya Chen",
      // No details or actions, but long: the clamp cuts it, so the card still expands (nothing stays unreadable).
      description:
        "Pushed the new empty-state illustrations to the shared folder. The dark versions are still rough, and I'd love a second pair of eyes on the bell icon at small sizes before Friday.",
      time: ago(5),
    },
    {
      source: "Linear",
      avatar: appAvatar("Linear"),
      title: "NC-12 moved to In review",
      description: "Swipe to dismiss: velocity threshold",
      time: ago(1),
      quickAction: { label: "Mark as read", icon: icons.check, dismissOnSelect: true },
    },
  ];
  return list;
}
