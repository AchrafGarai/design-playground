import type { DemoMeta } from "~/lib/meta-schema";

export const meta = {
  slug: "mood-ui",
  title: "Mood → UI",
  description:
    "Type a mood, an AI proposes a theme, the design system keeps it accessible, and the interface morphs live.",
  tags: ["ai", "design-system", "motion"],
  order: 1,
  status: "ready",
  ogImage: "/og/mood-ui.png",
} satisfies DemoMeta;
