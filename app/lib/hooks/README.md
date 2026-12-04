# Shared hooks

Behaviour that isn't tied to one demo or component: mount/unmount with an exit, focus, gestures, live regions.
Any demo imports them (`~/lib/hooks/use-presence`), and every `use-*.ts` here is published on its own:

```bash
npx shadcn@latest add https://<site>/r/use-presence.json
```

A component that uses them (the notification center) gets copies in its own `hooks/` folder when installed, so it
stays self-contained (`scripts/build-registry.mjs`).

## Rules (tested in `tests/unit/shared-hooks.test.ts`)

- Kebab-case files, `use-*.ts` for hooks (shadcn's naming). Helpers (`dom.ts`, `motion.ts`, `merge-props.ts`) sit next to them.
- Import only `react` and siblings (`./dom`). No `~/`, no packages: the files are copied into other projects as-is.
- No component's tokens or markup: take selectors and custom-property names as options (see `use-swipe`, `use-line-clamp`).
- A new hook gets a one-line description in `HOOKS` in `scripts/build-registry.mjs` (the build fails without one).

| Hook | What it does |
| --- | --- |
| `use-presence` | keeps an element mounted until its exit transition ends |
| `use-entrance` | a positioned popover's entrance: placed, then entered |
| `use-controllable-state` | controlled (value + onChange) or uncontrolled (defaultValue) |
| `use-roving-focus` | arrow keys, Home and End through a list; one tab stop |
| `use-swipe` | swipe to dismiss, velocity-matched spring back |
| `use-line-clamp` | is clamped text cut off; full heights for a springy unclamp |
| `use-announcer` | live-region text for arrivals, coalesced |
| `use-rise` | a key that changes when a number goes up (replay an animation) |
| `use-now` | one shared clock for relative times |
