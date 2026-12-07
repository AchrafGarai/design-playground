// Merges prop-getter output with consumer props: handlers both run (consumer first, can preventDefault to skip
// ours), refs both receive the node, classNames join, styles merge, everything else: consumer wins.
import type * as React from "react";

type AnyProps = Record<string, unknown>;

export function composeRefs<T>(...refs: (React.Ref<T> | undefined)[]) {
  return (node: T | null) => {
    for (const ref of refs) {
      if (typeof ref === "function") ref(node);
      else if (ref) (ref as React.RefObject<T | null>).current = node;
    }
  };
}

// `object`, not `AnyProps`: typed props (React.ButtonHTMLAttributes…) have no index signature, so they wouldn't fit.
export function mergeProps<A extends object, B extends object>(oursIn: A, theirsIn?: B): A & B {
  const ours = oursIn as AnyProps;
  const theirs = theirsIn as AnyProps | undefined;
  if (!theirs) return ours as A & B;
  const out: AnyProps = { ...ours, ...theirs };
  for (const key of Object.keys(ours)) {
    const a = ours[key];
    const b = theirs[key];
    if (b === undefined) {
      out[key] = a;
      continue;
    }
    if (/^on[A-Z]/.test(key) && typeof a === "function" && typeof b === "function") {
      out[key] = (event: { defaultPrevented?: boolean }) => {
        (b as (e: unknown) => void)(event);
        if (!event?.defaultPrevented) (a as (e: unknown) => void)(event);
      };
    } else if (key === "ref") {
      out[key] = composeRefs(a as React.Ref<unknown>, b as React.Ref<unknown>);
    } else if (key === "className") {
      out[key] = [a, b].filter(Boolean).join(" ");
    } else if (key === "style") {
      out[key] = { ...(a as object), ...(b as object) };
    }
  }
  return out as A & B;
}
