// app/lib/hooks is copied as-is into other projects (the shadcn registry, see scripts/build-registry.mjs): each file
// may import only React and its own siblings, and must not hard-code one component's tokens or markup.
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { appDir, importsOf, stripComments } from "./helpers";

const dir = path.join(appDir, "lib", "hooks");
const files = readdirSync(dir).filter((f) => f.endsWith(".ts"));

describe("shared hooks stay portable", () => {
  for (const file of files) {
    it(`${file} imports only react and its siblings, and names no component`, () => {
      const full = path.join(dir, file);
      const bad = importsOf(full).filter((spec) => spec !== "react" && !/^\.\/[\w-]+$/.test(spec));
      expect(bad).toEqual([]);
      expect(stripComments(readFileSync(full, "utf8"))).not.toMatch(/--nc-|data-nc/);
    });
  }

  it("follows the shadcn file naming (kebab-case, use-*.ts for hooks)", () => {
    expect(files.filter((f) => !/^[a-z][a-z-]*\.ts$/.test(f))).toEqual([]);
  });
});
