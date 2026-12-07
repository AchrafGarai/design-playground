import type { DemoMeta } from "~/lib/meta-schema";

export const meta = {
  slug: "hold-to-confirm",
  title: "Hold to confirm",
  description:
    "A button you press and hold to confirm a weighty action, here deploying releases, instead of a confirm dialog. The hold is the confirmation: let go early and nothing happens.",
  tryIt: [
    "Press and hold a release's round button: the ring fills, and the release ships when it's full.",
    "Let go before it's full: the ring slides back and nothing is deployed.",
    "Hold the blue “Deploy everything” to ship both at once.",
    "Keyboard: Tab to a button and press Enter twice.",
    "Turn on “Make it fail” to see what an error looks like.",
  ],
  tags: ["component", "motion", "accessibility"],
  order: 4,
  status: "ready",
} satisfies DemoMeta;
