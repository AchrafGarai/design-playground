import { useEffect, useRef, useState } from "react";
import "./notification-center/tokens.css";
import { useTheme } from "~/lib/theme";
import { Button } from "./notification-center/ui/button";

// Layer 1: the token specimen. The component itself comes after sign-off (docs/decisions.md).
// The docs chrome uses playground tokens; everything inside [data-nc] reads only --nc-* tokens.

const THEMES = [{ id: "portfolio", label: "Portfolio" }] as const;
type ThemeId = (typeof THEMES)[number]["id"];

const GROUPS: { title: string; tokens: string[] }[] = [
  {
    title: "Colour",
    tokens: [
      "surface",
      "surface-hover",
      "panel",
      "badge",
      "badge-fg",
      "sonar",
      "title",
      "fg",
      "meta",
      "line",
      "line-strong",
      "accent",
      "action",
      "action-fg",
      "danger",
    ],
  },
  {
    title: "Type",
    tokens: ["title-size", "title-weight", "body-size", "meta-size", "action-size", "action-weight", "line-height"],
  },
  {
    title: "Space & radius",
    tokens: [
      "width",
      "gap",
      "pad",
      "section-gap",
      "radius",
      "radius-action",
      "radius-panel",
      "panel-offset",
      "avatar-size",
      "trigger-size",
      "badge-size",
    ],
  },
  {
    title: "Motion",
    tokens: [
      "duration-instant",
      "duration-fast",
      "duration-base",
      "duration-slow",
      "stagger",
      "enter-distance",
      "sonar-duration",
      "sonar-scale",
      "cascade-stagger",
      "spring-snappy-duration",
      "move-duration",
      "size-duration",
      "spring-smooth-duration",
    ],
  },
];

const MOTIONS = ["enter", "reflow", "open", "expand", "exit", "fade"] as const;

function useResolvedTokens(ref: React.RefObject<HTMLElement | null>, theme: ThemeId) {
  const mode = useTheme(); // light/dark from the shell: re-read when it flips
  const [values, setValues] = useState<Record<string, string>>({});
  // biome-ignore lint/correctness/useExhaustiveDependencies: re-read when the theme block or mode changes
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const cs = getComputedStyle(el);
    const next: Record<string, string> = {};
    for (const g of GROUPS) for (const t of g.tokens) next[t] = cs.getPropertyValue(`--nc-${t}`).trim();
    setValues(next);
  }, [ref, theme, mode]);
  return values;
}

function MotionLane({ name }: { name: (typeof MOTIONS)[number] }) {
  const [on, setOn] = useState(false);
  const isHeight = name === "expand";
  const isFade = name === "fade" || name === "exit";
  return (
    <div className="flex items-center gap-3">
      <Button variant="outline" className="w-20" aria-pressed={on} onClick={() => setOn((v) => !v)}>
        {name}
      </Button>
      <div className="relative h-(--nc-action-height) flex-1 overflow-hidden [container-type:inline-size] rounded-(--nc-radius-action) border border-(--nc-line)">
        <div
          className="absolute top-1/2 left-1 rounded-(--nc-radius-icon) bg-(--nc-action)"
          style={{
            width: "var(--nc-avatar-size)",
            height: isHeight ? undefined : "var(--nc-avatar-size)",
            translate: isHeight || isFade ? "0 -50%" : on ? "calc(100cqw - 100% - 0.5rem) -50%" : "0 -50%",
            opacity: isFade && on ? 0 : 1,
            blockSize: isHeight ? (on ? "calc(var(--nc-action-height) - 0.5rem)" : "0.5rem") : undefined,
            transitionProperty: "translate, opacity, block-size",
            transitionDuration: `var(--nc-${name === "fade" ? "fade" : name}-duration)`,
            transitionTimingFunction: `var(--nc-${name === "fade" ? "fade" : name}-easing)`,
          }}
        />
      </div>
    </div>
  );
}

/** Token specimen (Layer 1). Not the demo: kept for the docs pages. */
export function TokenSpecimen() {
  const [theme, setTheme] = useState<ThemeId>("portfolio");
  const root = useRef<HTMLDivElement>(null);
  const values = useResolvedTokens(root, theme);

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-8 px-6 pt-20 pb-16">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="text-xl text-contrast">Tokens</h2>
          <p className="text-sm text-secondary-text">Layer 1. Switch the theme: only the token block changes.</p>
        </div>
        <fieldset className="flex gap-1">
          <legend className="sr-only">Theme</legend>
          {THEMES.map((t) => (
            <button
              key={t.id}
              type="button"
              className="chip"
              aria-pressed={theme === t.id}
              onClick={() => setTheme(t.id)}
            >
              {t.label}
            </button>
          ))}
        </fieldset>
      </header>

      <div
        ref={root}
        data-nc=""
        data-nc-theme={theme}
        className="flex flex-col gap-8 rounded-(--nc-radius) bg-(--nc-panel) p-6 font-(family-name:--nc-font) text-(--nc-fg)"
      >
        {/* Specimen card: static, shows type/colour/space/radius together. Not the component. */}
        <article
          aria-label="Specimen"
          className="flex w-full max-w-(--nc-width) flex-col gap-(--nc-section-gap) rounded-(--nc-radius) border border-(--nc-line) bg-(--nc-surface) p-(--nc-pad) shadow-(--nc-shadow) backdrop-blur-md"
        >
          <div className="flex gap-3">
            <div aria-hidden className="size-(--nc-avatar-size) shrink-0 rounded-(--nc-radius-icon) bg-(--nc-panel)" />
            <div className="flex min-w-0 flex-col gap-(--nc-content-gap) leading-(--nc-line-height)">
              <p className="text-(length:--nc-title-size) font-(--nc-title-weight) text-(--nc-title)">Build finished</p>
              <p className="text-(length:--nc-body-size)">playground · main deployed to Cloudflare Pages.</p>
              <p className="text-(length:--nc-meta-size) text-(--nc-meta)">2 min ago</p>
            </div>
          </div>
          <div className="flex gap-2">
            <Button>Open</Button>
            <Button variant="ghost">Later</Button>
            <Button variant="danger">Roll back</Button>
          </div>
        </article>

        <section aria-labelledby="nc-motion" className="flex flex-col gap-2">
          <h3 id="nc-motion" className="text-sm font-(--nc-title-weight) text-(--nc-title)">
            Motion (click twice fast: transitions retarget)
          </h3>
          <div className="flex flex-col gap-2">
            {MOTIONS.map((m) => (
              <MotionLane key={m} name={m} />
            ))}
          </div>
        </section>

        <div className="grid gap-6 sm:grid-cols-2">
          {GROUPS.map((g) => (
            <section key={g.title} aria-label={g.title}>
              <h3 className="mb-2 text-sm font-(--nc-title-weight) text-(--nc-title)">{g.title}</h3>
              <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-(length:--nc-meta-size)">
                {g.tokens.map((t) => (
                  <div key={t} className="contents">
                    <dt className="flex items-center gap-2 text-(--nc-title)">
                      {g.title === "Colour" && (
                        <span
                          aria-hidden
                          className="size-3 rounded-full border border-(--nc-line-strong)"
                          style={{ background: `var(--nc-${t})` }}
                        />
                      )}
                      --nc-{t}
                    </dt>
                    <dd className="truncate text-(--nc-fg)">{values[t]}</dd>
                  </div>
                ))}
              </dl>
            </section>
          ))}
        </div>
      </div>
    </div>
  );
}
