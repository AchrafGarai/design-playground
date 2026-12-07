import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { ease } from "~/design-system/motion";
import { appDir, rel, stripComments, walk } from "./helpers";

// One motion feel across the site: every easing comes from the --ease-* tokens (or motion.ts for Motion).
// A line may hold a raw curve only where it defines a custom property (a token, or a component's token with a
// stock fallback). Everywhere else: var(--ease-*), Tailwind's ease-* utilities, or motion.ts.
const TOKENS = path.join(appDir, "design-system", "tokens.css");
const MOTION_TS = path.join(appDir, "design-system", "motion.ts");
// Builds an ease-out whose start matches the finger's release speed (no overshoot): a curve computed, not picked.
const VELOCITY_CURVE = path.join(appDir, "lib", "hooks", "motion.ts");

const RAW_CURVE = /cubic-bezier\(|\bsteps\(/;
const CSS_KEYWORD =
  /(?:transition|animation)[\w-]*\s*:[^;]*(?<![\w-])(?:ease|ease-in|ease-out|ease-in-out|linear)(?![\w(-])/;
const MOTION_JS = /\btype:\s*["']spring["']|\bease:\s*["'[]/;
const DEFINES_TOKEN = /^\s*--[\w-]+\s*:/;

describe("motion: one feel", () => {
  it("no raw easing outside the tokens", () => {
    const hits: string[] = [];
    const files = walk(appDir).filter(
      (f) => ![TOKENS, MOTION_TS, VELOCITY_CURVE].includes(f) && /\.(css|tsx?)$/.test(f),
    );
    for (const file of files) {
      stripComments(readFileSync(file, "utf8"))
        .split("\n")
        .forEach((line, i) => {
          if (DEFINES_TOKEN.test(line)) return;
          if (RAW_CURVE.test(line) || CSS_KEYWORD.test(line) || MOTION_JS.test(line))
            hits.push(`${rel(file)}:${i + 1}  ${line.trim()}`);
        });
    }
    expect(hits).toEqual([]);
  });

  it("motion.ts matches the --ease-* tokens", () => {
    const css = readFileSync(TOKENS, "utf8");
    for (const [name, curve] of Object.entries(ease)) {
      const m = css.match(new RegExp(`--ease-${name}:\\s*cubic-bezier\\(([^)]*)\\)`));
      expect(m?.[1]?.split(",").map(Number), name).toEqual([...curve]);
    }
  });
});
