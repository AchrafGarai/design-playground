// Builds the shadcn registry for shareable components: public/r/<name>.json (+ an index at public/r/registry.json).
// Static JSON served by the site; anyone installs with:
//   npx shadcn@latest add https://<site>/r/notification-center.json
// No npm package, no accounts: it ships with every deploy. Runs before `react-router build` (see package.json).
// Every file in the component's folder is included automatically, keeping its folder structure (the code uses
// relative imports only), under components/<name>/ in the consumer's project.
import { mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import path from "node:path";

const root = path.resolve(import.meta.dirname, "..");
const pkg = JSON.parse(readFileSync(path.join(root, "package.json"), "utf8"));
const out = path.join(root, "public", "r");

/** Components to publish. Add an entry to share another one. */
const items = [
  {
    name: "notification-center",
    title: "Notification center",
    description:
      "A bell that opens a panel of persistent, expandable notifications: compound components, a headless hook, " +
      "swipe to dismiss, full keyboard and screen-reader support, themed by CSS tokens.",
    dir: "app/demos/notification-center/notification-center",
    dependencies: ["radix-ui", "class-variance-authority", "clsx", "tailwind-merge"],
  },
];

const version = (name) => {
  const range = pkg.dependencies?.[name] ?? pkg.devDependencies?.[name];
  return range ? `${name}@${range}` : name;
};

/** The shadcn CLI strips every comment at the very top of an installed file, and those headers are often the best
 *  documentation in it. In the published copy only, move the header just below the imports (TS/JS), or below an
 *  `@charset` rule (CSS), where it survives. The source files stay as they are. */
const HEADER = /^((?:\s*(?:\/\/[^\n]*|\/\*[\s\S]*?\*\/)\s*\n)+)/;
function keepHeader(rel, content) {
  const m = content.match(HEADER);
  if (!m) return content;
  const header = m[1].trim();
  const rest = content.slice(m[1].length);
  if (rel.endsWith(".css")) return `@charset "utf-8";\n${header}\n${rest}`;
  if (!/\.(tsx?|mjs|js)$/.test(rel)) return content;
  // After the last top-level import (single- or multi-line); with no imports, after a no-op export.
  const imports = [...rest.matchAll(/^import[\s\S]*?from\s*["'][^"']+["'];?\n|^import\s*["'][^"']+["'];?\n/gm)];
  const last = imports[imports.length - 1];
  if (!last || last.index === undefined) return `export {};\n${header}\n${rest}`;
  const end = last.index + last[0].length;
  return `${rest.slice(0, end)}\n${header}\n${rest.slice(end)}`;
}

function walk(dir) {
  return readdirSync(dir).flatMap((entry) => {
    const p = path.join(dir, entry);
    return statSync(p).isDirectory() ? walk(p) : [p];
  });
}

mkdirSync(out, { recursive: true });
const index = [];
for (const item of items) {
  const dir = path.join(root, item.dir);
  const files = walk(dir)
    .sort()
    .map((file) => {
      const rel = path.relative(dir, file).split(path.sep).join("/");
      return {
        path: `${item.dir}/${rel}`,
        type: "registry:component",
        target: `components/${item.name}/${rel}`,
        content: keepHeader(rel, readFileSync(file, "utf8")),
      };
    });
  const json = {
    $schema: "https://ui.shadcn.com/schema/registry-item.json",
    name: item.name,
    type: "registry:block",
    title: item.title,
    description: item.description,
    dependencies: item.dependencies.map(version),
    files,
  };
  writeFileSync(path.join(out, `${item.name}.json`), `${JSON.stringify(json, null, 2)}\n`);
  index.push({ name: item.name, type: json.type, title: item.title, description: item.description });
  console.log(`registry: ${item.name} (${files.length} files) → public/r/${item.name}.json`);
}
writeFileSync(
  path.join(out, "registry.json"),
  `${JSON.stringify({ $schema: "https://ui.shadcn.com/schema/registry.json", name: "playground", homepage: "https://playground.pages.dev", items: index }, null, 2)}\n`,
);
