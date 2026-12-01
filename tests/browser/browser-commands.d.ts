// Types for the custom commands in commands.ts (a separate name: TypeScript ignores a .d.ts next to a same-named .ts).
import "vitest/browser";

declare module "vitest/browser" {
  interface BrowserCommands {
    pointerDown(
      role: string,
      name: string,
      offsetX: number,
      offsetY: number,
      button?: "left" | "middle",
    ): Promise<void>;
    pointerMove(dx: number, dy: number, steps: number, stepDelay: number): Promise<void>;
    pointerUp(): Promise<void>;
    colorScheme(scheme: "light" | "dark"): Promise<void>;
  }
}
