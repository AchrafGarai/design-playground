// shadcn/ui Button, vendored and re-pointed at the --nc-* tokens. Taken as-is because a button is a solved problem;
// only the colours, radius, type and motion now come from tokens.css. asChild uses radix Slot.
import { cva, type VariantProps } from "class-variance-authority";
import { Slot } from "radix-ui";
import type * as React from "react";
import { cn } from "./cn";

const buttonVariants = cva(
  [
    "inline-flex shrink-0 items-center justify-center gap-1.5 whitespace-nowrap outline-none select-none",
    "h-(--nc-action-height) rounded-(--nc-radius-action) px-3 font-(family-name:--nc-font)",
    "text-(length:--nc-action-size) font-(--nc-action-weight)",
    "transition-[background-color,color,scale] duration-(--nc-press-duration) ease-(--nc-press-easing)",
    "active:scale-(--nc-press-scale)",
    "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--nc-accent)",
    "disabled:pointer-events-none disabled:opacity-50",
    "[&_svg]:pointer-events-none [&_svg]:shrink-0",
  ].join(" "),
  {
    variants: {
      variant: {
        default: "bg-(--nc-action) text-(--nc-action-fg)",
        ghost: "text-(--nc-title) hover:bg-(--nc-surface-hover)",
        outline: "border border-(--nc-line-strong) text-(--nc-title) hover:bg-(--nc-surface-hover)",
        danger: "text-(--nc-danger) hover:bg-(--nc-surface-hover)",
      },
      size: {
        default: "",
        icon: "size-(--nc-trigger-size) rounded-(--nc-radius-round) px-0",
      },
    },
    defaultVariants: { variant: "default", size: "default" },
  },
);

export type ButtonProps = React.ComponentProps<"button"> & VariantProps<typeof buttonVariants> & { asChild?: boolean };

export function Button({ className, variant, size, asChild = false, ...props }: ButtonProps) {
  const Comp = asChild ? Slot.Root : "button";
  return (
    <Comp
      data-slot="button"
      data-variant={variant ?? "default"}
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  );
}
