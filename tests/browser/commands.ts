// Custom browser commands: they run in Node and drive the real browser (Playwright is the provider), for the few
// things Vitest's userEvent doesn't cover: stepped pointer drags (swipe, canvas pan) and prefers-color-scheme.
import type { BrowserCommand } from "vitest/node";

interface Ctx {
  page: {
    mouse: {
      move(x: number, y: number): Promise<void>;
      down(o?: { button?: "left" | "middle" }): Promise<void>;
      up(o?: { button?: "left" | "middle" }): Promise<void>;
    };
    emulateMedia(o: { colorScheme: "light" | "dark" }): Promise<void>;
    waitForTimeout(ms: number): Promise<void>;
  };
  frame(): Promise<{
    getByRole(
      role: string,
      o: { name: string },
    ): { first(): { boundingBox(): Promise<{ x: number; y: number; width: number; height: number } | null> } };
  }>;
}

let pointer = { x: 0, y: 0 };
let held: "left" | "middle" = "left";

/** Presses the mouse on an element found by role + accessible name (substring). Offsets are px from its top-left;
 *  negative ones count from the right/bottom edge. */
export const pointerDown: BrowserCommand<
  [role: string, name: string, offsetX: number, offsetY: number, button?: "left" | "middle"]
> = async (context, role, name, offsetX, offsetY, button = "left") => {
  const ctx = context as unknown as Ctx;
  const frame = await ctx.frame();
  const box = await frame.getByRole(role, { name }).first().boundingBox();
  if (!box) throw new Error(`pointerDown: no ${role} named "${name}"`);
  pointer = {
    x: box.x + (offsetX < 0 ? box.width + offsetX : offsetX),
    y: box.y + (offsetY < 0 ? box.height + offsetY : offsetY),
  };
  held = button;
  await ctx.page.mouse.move(pointer.x, pointer.y);
  await ctx.page.mouse.down({ button });
};

/** Moves the pressed pointer by (dx, dy) in `steps` moves, waiting `stepDelay` ms between them (sets the speed). */
export const pointerMove: BrowserCommand<[dx: number, dy: number, steps: number, stepDelay: number]> = async (
  context,
  dx,
  dy,
  steps,
  stepDelay,
) => {
  const ctx = context as unknown as Ctx;
  const start = { ...pointer };
  for (let i = 1; i <= steps; i++) {
    pointer = { x: start.x + (dx * i) / steps, y: start.y + (dy * i) / steps };
    await ctx.page.mouse.move(pointer.x, pointer.y);
    if (stepDelay) await ctx.page.waitForTimeout(stepDelay);
  }
};

export const pointerUp: BrowserCommand<[]> = async (context) => {
  await (context as unknown as Ctx).page.mouse.up({ button: held });
};

/** Emulates the OS light/dark preference (prefers-color-scheme). */
export const colorScheme: BrowserCommand<[scheme: "light" | "dark"]> = async (context, scheme) => {
  await (context as unknown as Ctx).page.emulateMedia({ colorScheme: scheme });
};
