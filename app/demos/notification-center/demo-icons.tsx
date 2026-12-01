// Demo-only glyphs (the consumer's icons, not the component's).
import type * as React from "react";

type IconProps = React.SVGProps<SVGSVGElement>;
const base = {
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.75,
  strokeLinecap: "round",
  strokeLinejoin: "round",
  focusable: false,
} as const;

export const BellIcon = (p: IconProps) => (
  <svg aria-hidden="true" {...base} {...p}>
    <path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9" />
    <path d="M10.3 21a1.94 1.94 0 0 0 3.4 0" />
  </svg>
);
export const ReplyIcon = (p: IconProps) => (
  <svg aria-hidden="true" {...base} {...p}>
    <path d="m9 17-5-5 5-5" />
    <path d="M20 18v-2a4 4 0 0 0-4-4H4" />
  </svg>
);
export const CheckIcon = (p: IconProps) => (
  <svg aria-hidden="true" {...base} {...p}>
    <path d="M20 6 9 17l-5-5" />
  </svg>
);
export const RetryIcon = (p: IconProps) => (
  <svg aria-hidden="true" {...base} {...p}>
    <path d="M3 12a9 9 0 0 1 15-6.7L21 8" />
    <path d="M21 3v5h-5" />
    <path d="M21 12a9 9 0 0 1-15 6.7L3 16" />
    <path d="M8 16H3v5" />
  </svg>
);
