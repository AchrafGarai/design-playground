// Builds the shadcn registry for shareable components: public/r/<name>.json (+ an index at public/r/registry.json).
// Static JSON served by the site; anyone installs with:
//   npx shadcn@latest add https://<site>/r/notification-center.json
// No npm package, no accounts: it ships with every deploy. Runs before `react-router build` (see package.json).
// Every file in the component's folder is included automatically, keeping its folder structure, under
// components/<name>/ in the consumer's project. Shared hooks it imports from ~/lib/hooks (and what they import) are
// copied into its hooks/ folder with the import rewritten, so an install is self-contained.
// Every hook in app/lib/hooks is also published on its own: npx shadcn@latest add https://<site>/r/use-presence.json
import { mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import path from "node:path";

const root = path.resolve(import.meta.dirname, "..");
const pkg = JSON.parse(readFileSync(path.join(root, "package.json"), "utf8"));
const out = path.join(root, "public", "r");
const sharedDir = path.join(root, "app", "lib", "hooks");
const SHARED = /(["'])~\/lib\/hooks\/([\w-]+)\1/g;
const SIBLING = /from\s*["']\.\/([\w-]+)["']/g;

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
  {
    name: "hold-to-confirm",
    title: "Hold to confirm",
    description:
      "Press and hold to confirm a destructive action, instead of a dialog: a bar or a round icon-only ring on one " +
      "headless hook. Pointer capture with a cancel zone, press twice from a keyboard, async confirm, plain CSS tokens.",
    dir: "app/demos/hold-to-confirm/hold-to-confirm",
    dependencies: [],
  },
];

/** Every shared hook is published; each needs a one-line description here. */
const HOOKS = {
  "use-announcer": 'Polite live-region text for arrivals in a list, coalesced ("3 new notifications").',
  "use-controllable-state": "State a parent may control (value + onChange) or leave uncontrolled (defaultValue).",
  "use-entrance": "A positioned popover's entrance in two beats: placed (side known), then entered (animation done).",
  "use-line-clamp": "Whether clamped text is cut off, plus each line's full height for a springy unclamp.",
  "use-now": "One shared clock for relative times, ticking only while used and refreshing on tab return.",
  "use-presence": "Keeps an element mounted until its exit transition ends (with a fallback timeout).",
  "use-rise": "A key that changes each time a number goes up: replays a one-shot CSS animation.",
  "use-roving-focus": "Arrow keys, Home and End move focus through a list; one tab stop (roving tabindex).",
  "use-swipe": "Swipe to dismiss with axis lock, rubber band, release projection and a velocity-matched spring back.",
};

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

/** A shared file and everything it imports from its own folder, transitively: file names without extension. */
function withSiblings(names) {
  const seen = new Set();
  const visit = (name) => {
    if (seen.has(name)) return;
    seen.add(name);
    for (const m of readFileSync(path.join(sharedDir, `${name}.ts`), "utf8").matchAll(SIBLING)) visit(m[1]);
  };
  for (const name of names) visit(name);
  return [...seen].sort();
}

/** The registry entry for one shared file, installed at `${targetDir}/<name>.ts`. */
const sharedFile = (name, type, targetDir) => ({
  path: `app/lib/hooks/${name}.ts`,
  type,
  target: `${targetDir}/${name}.ts`,
  content: keepHeader(`${name}.ts`, readFileSync(path.join(sharedDir, `${name}.ts`), "utf8")),
});

mkdirSync(out, { recursive: true });
const index = [];
for (const item of items) {
  const dir = path.join(root, item.dir);
  const shared = new Set();
  const files = walk(dir)
    .sort()
    .map((file) => {
      const rel = path.relative(dir, file).split(path.sep).join("/");
      // ~/lib/hooks/x → a relative path to the copy in this component's hooks/ folder.
      const content = readFileSync(file, "utf8").replace(SHARED, (_, q, name) => {
        shared.add(name);
        const to = path.posix.relative(path.posix.dirname(rel), `hooks/${name}`);
        return `${q}${to.startsWith(".") ? to : `./${to}`}${q}`;
      });
      return {
        path: `${item.dir}/${rel}`,
        type: "registry:component",
        target: `components/${item.name}/${rel}`,
        content: keepHeader(rel, content),
      };
    });
  for (const name of withSiblings(shared)) {
    const target = `components/${item.name}/hooks/${name}.ts`;
    if (files.some((f) => f.target === target)) throw new Error(`${item.name}: hooks/${name}.ts exists in both places`);
    files.push(sharedFile(name, "registry:component", `components/${item.name}/hooks`));
  }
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

// Each shared hook on its own, with the helpers it needs, under hooks/ in the consumer's project.
for (const file of readdirSync(sharedDir).filter((f) => /^use-[\w-]+\.ts$/.test(f))) {
  const name = file.replace(/\.ts$/, "");
  const description = HOOKS[name];
  if (!description) throw new Error(`app/lib/hooks/${file}: add a description to HOOKS in build-registry.mjs`);
  const json = {
    $schema: "https://ui.shadcn.com/schema/registry-item.json",
    name,
    type: "registry:hook",
    title: name,
    description,
    files: withSiblings([name]).map((n) => sharedFile(n, "registry:hook", "hooks")),
  };
  writeFileSync(path.join(out, `${name}.json`), `${JSON.stringify(json, null, 2)}\n`);
  index.push({ name, type: json.type, title: name, description });
}
console.log(`registry: ${index.length - items.length} shared hooks → public/r/use-*.json`);

writeFileSync(
  path.join(out, "registry.json"),
  `${JSON.stringify({ $schema: "https://ui.shadcn.com/schema/registry.json", name: "playground", homepage: "https://playground.pages.dev", items: index }, null, 2)}\n`,
);
