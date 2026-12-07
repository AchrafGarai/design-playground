// The demo: a real case, not a button on its own. Two pending releases and "Deploy everything", built only from the
// design system (.card, .card-list, .card-row, the label utility, .btn, the colour roles), so a change there changes
// this page too. Deploying is weighty but not destructive: "Deploy everything", the one call to action, is the primary
// variant (the playground's accent blue), and the rows' rings echo it in their progress only
// (the accent tone: the arc fills blue, the button stays black; an error is still red).
//
// Theme: the component follows a shadcn project's variables by default; the playground's demos pass
// theme="portfolio", the playground's own tokens (its blue as the primary colour).
//
// Keyboard: the rings are one tab stop (the shared useRovingFocus): ↑ ↓ move between rows, Enter twice deploys, Tab
// goes on to "Deploy everything". When a row leaves, focus moves to its neighbour or to the empty state, never back
// to the top of the page.
import { type ReactNode, useId, useRef, useState } from "react";
import { cx, InstallCommand } from "~/design-system";
import { useRovingFocus } from "~/lib/hooks/use-roving-focus";
import { HoldRing, HoldToConfirm, holdLabels } from "./hold-to-confirm";

type Release = { id: string; name: string; version: string; commits: number; leaving?: boolean };

const SAMPLES: Release[] = [
  { id: "web", name: "Web app", version: "v2.4.1", commits: 3 },
  { id: "api", name: "API", version: "v1.9.0", commits: 5 },
];

const CHECK_MS = 700; // a deployed row keeps its check this long…
const FOLD_MS = 300; // …then folds away (duration-300 on the <li>)

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;

/** Pretend to deploy. A rejection becomes the button's error state ("Couldn't deploy"). */
const fakeDeploy = (fail: boolean) =>
  new Promise<void>((resolve, reject) =>
    setTimeout(() => (fail ? reject(new Error("Network error")) : resolve()), 700),
  );

/** The button already shows and announces the failure; a real app would also report it here. */
const onError = () => {};

export default function Demo() {
  const [releases, setReleases] = useState(SAMPLES);
  const [fail, setFail] = useState(false);
  const headingId = useId();
  const hintId = useId();
  const card = useRef<HTMLElement>(null);
  const roving = useRovingFocus(releases.map((r) => r.id));
  /** The list as it is now: a deploy's timers run after other rows may have left. */
  const latest = useRef(releases);
  latest.current = releases;
  /** Set when the last row leaves with focus in the card: the empty state's button takes it. */
  const focusEmptyState = useRef(false);
  const emptyButton = useRef<HTMLButtonElement>(null);
  /** The last rows are folding away: the footer folds with them and the empty state unfolds in the same 300ms, so
   *  the card changes height in one move (swapping them at the end made the card jump, and it's centred: a flicker). */
  const [emptying, setEmptying] = useState(false);

  /** Before rows leave, move focus off them: to the next row that stays, else the previous, else the empty state. */
  const handOffFocus = (ids: string[]) => {
    const focused = document.activeElement;
    if (!card.current?.contains(focused)) return;
    const order = latest.current.map((r) => r.id);
    const staying = order.filter((id) => !ids.includes(id));
    if (staying.length === 0) {
      if (emptyButton.current) emptyButton.current.focus();
      else focusEmptyState.current = true;
      return;
    }
    const from = order.findIndex((id) => ids.includes(id) && focused?.closest(`[data-release="${id}"]`));
    if (from === -1) return; // focus is on something that stays (the footer's bar)
    const next = order.slice(from).find((id) => staying.includes(id)) ?? staying[staying.length - 1];
    if (next) roving.focus(next);
  };

  /** Deploy, let the check show, fold the rows away, then drop them. */
  const deploy = async (ids: string[]) => {
    await fakeDeploy(fail);
    const done = (r: Release) => ids.includes(r.id);
    setTimeout(() => {
      if (latest.current.every((r) => done(r) || r.leaving)) setEmptying(true); // these are the last ones
      setReleases((rs) => rs.map((r) => (done(r) ? { ...r, leaving: true } : r)));
    }, CHECK_MS);
    setTimeout(() => {
      handOffFocus(ids);
      setReleases((rs) => rs.filter((r) => !done(r)));
    }, CHECK_MS + FOLD_MS);
  };

  const restore = () => {
    setEmptying(false);
    setReleases(SAMPLES);
    // This button is about to go: hand focus to the first ring once it's there.
    requestAnimationFrame(() => roving.focus(SAMPLES[0]?.id ?? ""));
  };

  const count = releases.length;

  return (
    <div className="absolute inset-0 overflow-y-auto">
      <div className="flex min-h-full flex-col items-center justify-between gap-8 px-4 pt-20 pb-4">
        <div className="flex w-full flex-1 items-center justify-center">
          <section ref={card} aria-labelledby={headingId} className="card w-full max-w-sm">
            <h2 id={headingId} className="label px-4 pt-3 pb-2">
              Pending releases <span className="tabular-nums">{count}</span>
            </h2>
            <p id={hintId} className="sr-only">
              Arrow keys move between releases.
            </p>

            {count > 0 && (
              <>
                <ol className="card-list" {...roving.getContainerProps()}>
                  {releases.map((release) => (
                    <ReleaseRow
                      key={release.id}
                      release={release}
                      hintId={hintId}
                      ringProps={roving.getItemProps(release.id)}
                      onDeploy={() => deploy([release.id])}
                    />
                  ))}
                </ol>
                <Fold leaving={emptying}>
                  <div className="card-row border-line border-t">
                    <RowText keep title="Deploy everything" meta={plural(count, "release")} />
                    <HoldToConfirm
                      size="sm"
                      theme="portfolio"
                      variant="primary"
                      icon={<SendIcon />}
                      labels={holdLabels("deploy all", "Everything is live", "Deploying all…")}
                      onError={onError}
                      onConfirm={() => deploy(releases.map((r) => r.id))}
                    />
                  </div>
                </Fold>
              </>
            )}
            {(count === 0 || emptying) && (
              <Fold entering>
                <div className="flex flex-col items-center gap-3 border-line border-t px-4 py-6 text-center">
                  <p className="text-secondary-text text-xs">Everything is live.</p>
                  <button
                    type="button"
                    className="btn btn-secondary btn-pill"
                    ref={(el) => {
                      emptyButton.current = el;
                      if (el && focusEmptyState.current) {
                        focusEmptyState.current = false;
                        el.focus();
                      }
                    }}
                    onClick={restore}
                  >
                    Queue the samples again
                  </button>
                </div>
              </Fold>
            )}
          </section>
        </div>

        <div className="flex flex-col items-center gap-3">
          <button type="button" className="chip" aria-pressed={fail} onClick={() => setFail((f) => !f)}>
            Make it fail
          </button>
          <InstallCommand name="hold-to-confirm" />
        </div>
      </div>
    </div>
  );
}

type ReleaseRowProps = {
  release: Release;
  hintId: string;
  ringProps: ReturnType<ReturnType<typeof useRovingFocus>["getItemProps"]>;
  onDeploy: () => Promise<void>;
};

/** One release. Leaving, it folds: a one-row grid whose row goes from 1fr to 0fr. Overflow is clipped only while
 *  folding, so the ring's hint bubble isn't cut off the rest of the time. */
function ReleaseRow({ release, hintId, ringProps, onDeploy }: ReleaseRowProps) {
  const textId = useId();
  return (
    <li
      data-release={release.id}
      data-leaving={release.leaving || undefined}
      className="group grid grid-rows-[1fr] transition-[grid-template-rows,opacity] duration-300 ease-out data-leaving:grid-rows-[0fr] data-leaving:opacity-0"
    >
      <div className="min-h-0 group-data-leaving:overflow-hidden">
        <div className="card-row">
          <RowText
            id={textId}
            title={release.name}
            meta={`${release.version} · ${plural(release.commits, "commit")}`}
          />
          <HoldRing
            size="sm"
            theme="portfolio"
            captionPlacement="start"
            tone="accent"
            labels={holdLabels("deploy", `${release.name} ${release.version} is live`, "Deploying…")}
            {...ringProps}
            aria-describedby={`${textId} ${hintId}`} // "Hold to deploy", "Web app v2.4.1 · 3 commits. Arrow keys…"
            onError={onError}
            onConfirm={onDeploy}
          >
            <SendIcon />
          </HoldRing>
        </div>
      </div>
    </li>
  );
}

/** Folds its content away (`leaving`: a one-row grid whose row goes from 1fr to 0fr), or unfolds it as it mounts
 *  (`entering`: from 0fr, with @starting-style), in the same 300ms ease-out as a release row. */
function Fold({ leaving, entering, children }: { leaving?: boolean; entering?: boolean; children: ReactNode }) {
  return (
    <div
      data-leaving={leaving || undefined}
      className={cx(
        "grid grid-rows-[1fr] transition-[grid-template-rows,opacity] duration-300 ease-out data-leaving:grid-rows-[0fr] data-leaving:opacity-0",
        entering && "starting:grid-rows-[0fr] starting:opacity-0",
      )}
    >
      <div className="min-h-0 overflow-hidden">{children}</div>
    </div>
  );
}

/** A row's two lines: the name, and a quiet meta line (11px, as the sidebar's). */
function RowText({ id, title, meta, keep }: { id?: string; title: string; meta: string; keep?: boolean }) {
  return (
    // `keep`: never truncated; whatever sits beside it gives way instead (the footer, beside the wide bar).
    <div id={id} className={keep ? "flex-1 shrink-0" : "min-w-0 flex-1"}>
      <p className="truncate font-medium text-contrast text-xs">{title}</p>
      <p className="truncate text-3xs text-secondary-text tabular-nums">{meta}</p>
    </div>
  );
}

/** A paper plane (Lucide's "send", ISC): "send it out", where an up arrow read as "upload". */
function SendIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M14.536 21.686a.5.5 0 0 0 .937-.024l6.5-19a.496.496 0 0 0-.635-.635l-19 6.5a.5.5 0 0 0-.024.937l7.93 3.18a2 2 0 0 1 1.112 1.11z" />
      <path d="m21.854 2.147-10.94 10.939" />
    </svg>
  );
}
