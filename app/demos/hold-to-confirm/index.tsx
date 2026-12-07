// The demo page: a real case, not a button on its own. A queue of pending releases, built only from the design
// system (the .card surface, its .card-list, the label utility, .btn, the colour roles). Shipping to
// production is weighty but not destructive, so the holds use the neutral tone (an error is still red):
//   - each row ends in a small round HoldRing: deploy that service. Its hint ("Press again to deploy") appears as a
//     bubble before the ring, so it never covers the next row;
//   - the card ends in a "Deploy everything" row with the bar: the bigger, rarer action.
// A deploy that succeeds shows its check, then the row leaves the queue; "Make it fail" shows the error path. Nothing
// here has its own colours or sizes: change the playground's tokens or primitives and this page follows.
// Keyboard: the rings are one tab stop (the shared useRovingFocus, as in the notification center): ↑ ↓ move between
// rows, Home and End jump, Enter twice deploys, Tab goes on to "Deploy everything". When a row leaves, focus moves to
// its neighbour (or to the empty state), never back to the top of the page.
// At the bottom, as in the notification center demo: the demo's own controls and the install command.
import { useId, useRef, useState } from "react";
import { InstallCommand } from "~/design-system";
import { useRovingFocus } from "~/lib/hooks/use-roving-focus";
import { HoldRing, HoldToConfirm, holdLabels } from "./hold-to-confirm";

type Release = { id: string; name: string; version: string; meta: string };

const SAMPLES: Release[] = [
  { id: "web", name: "Web app", version: "v2.4.1", meta: "3 commits" },
  { id: "api", name: "API", version: "v1.9.0", meta: "5 commits, 1 migration" },
  { id: "worker", name: "Worker", version: "v0.8.3", meta: "1 commit" },
  { id: "docs", name: "Docs site", version: "v3.1.0", meta: "12 pages" },
];

/** How long the check shows (the hook's default resultDuration) before the row starts to fold away. */
const CHECK_MS = 700;
/** The fold: the row's height to 0 and its opacity out (the utilities on the <li> below). */
const FOLD_MS = 300;

/** Pretend to deploy: resolves after `ms`, or rejects if `fail`. */
const fakeDeploy = (ms: number, fail: boolean) =>
  new Promise<void>((resolve, reject) => setTimeout(() => (fail ? reject(new Error("Network error")) : resolve()), ms));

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
      {/* A paper plane (Lucide's "send", ISC): "send it out", where an up arrow read as "upload". */}
      <path d="M14.536 21.686a.5.5 0 0 0 .937-.024l6.5-19a.496.496 0 0 0-.635-.635l-19 6.5a.5.5 0 0 0-.024.937l7.93 3.18a2 2 0 0 1 1.112 1.11z" />
      <path d="m21.854 2.147-10.94 10.939" />
    </svg>
  );
}

export default function Demo() {
  const [releases, setReleases] = useState(SAMPLES);
  const [leaving, setLeaving] = useState<ReadonlySet<string>>(new Set());
  const [fail, setFail] = useState(false);
  const headingId = useId();
  const hintId = useId();
  const roving = useRovingFocus(releases.map((r) => r.id));
  const card = useRef<HTMLElement>(null);
  /** Set when the queue empties while focus is in the card: the empty state's button takes it. */
  const focusEmpty = useRef(false);
  /** The queue as it is now: a deploy's timers run after other rows may have left. */
  const order = useRef<string[]>([]);
  order.current = releases.map((r) => r.id);

  /** Where focus goes when `ids` leave: the next remaining row, else the previous, else the empty state. */
  const keepFocus = (ids: string[]) => {
    const focused = document.activeElement;
    if (!card.current?.contains(focused)) return; // focus is elsewhere: leave it alone
    const now = order.current;
    const leavingFocused = ids.some((id) => focused?.closest(`[data-release="${id}"]`));
    const rest = now.filter((id) => !ids.includes(id));
    if (rest.length === 0) {
      focusEmpty.current = true;
      return;
    }
    if (!leavingFocused) return; // e.g. the bar, still there
    const from = now.findIndex((id) => ids.includes(id));
    const next = now.slice(from).find((id) => !ids.includes(id)) ?? rest[rest.length - 1];
    if (next) roving.focus(next);
  };

  /** Let the check show, fold the rows away, then drop them (moving focus first, while its target still exists). */
  const remove = (ids: string[]) => {
    setTimeout(() => setLeaving((l) => new Set([...l, ...ids])), CHECK_MS);
    setTimeout(() => {
      keepFocus(ids);
      setReleases((r) => r.filter((x) => !ids.includes(x.id)));
      setLeaving((l) => new Set([...l].filter((id) => !ids.includes(id))));
    }, CHECK_MS + FOLD_MS);
  };

  const deploy = async (ids: string[]) => {
    await fakeDeploy(900, fail); // a rejection becomes the button's error state
    remove(ids);
  };

  /** The button already shows and announces "Couldn't deploy"; a real app would also log or report it here. */
  const onError = () => {};

  const count = releases.length;

  return (
    <div className="absolute inset-0 overflow-y-auto">
      <div className="flex min-h-full flex-col items-center justify-between gap-8 px-4 pt-20 pb-4">
        <div className="flex w-full flex-1 items-center justify-center">
          <section ref={card} aria-labelledby={headingId} className="card w-full max-w-md">
            <div className="flex items-baseline justify-between gap-3 px-4 pt-4 pb-3">
              <h2 id={headingId} className="label">
                Pending releases <span className="tabular-nums">{count}</span>
              </h2>
              {count > 1 && (
                // The keys, visible: a roving list is invisible to anyone who doesn't know to try the arrows.
                <p id={hintId} className="flex items-center gap-1 text-2xs text-secondary-text max-sm:hidden">
                  <kbd className="key">↑</kbd>
                  <kbd className="key">↓</kbd> to move, <kbd className="key">Enter</kbd> twice to deploy
                </p>
              )}
            </div>

            {count > 0 ? (
              <>
                <ol className="card-list" {...roving.getContainerProps()}>
                  {releases.map((release) => (
                    // The fold: a one-row grid whose row goes from 1fr to 0fr. overflow is clipped only while folding,
                    // so the ring's hint bubble isn't cut off the rest of the time.
                    <li
                      key={release.id}
                      data-release={release.id}
                      data-leaving={leaving.has(release.id) || undefined}
                      className="group grid grid-rows-[1fr] transition-[grid-template-rows,opacity] duration-300 ease-out data-leaving:grid-rows-[0fr] data-leaving:opacity-0"
                    >
                      <div className="min-h-0 group-data-leaving:overflow-hidden">
                        <div className="card-row">
                          <span className="min-w-0 flex-1">
                            <span
                              id={`${headingId}-${release.id}`}
                              className="block truncate font-medium text-contrast text-sm"
                            >
                              {release.name}
                            </span>
                            <span className="block truncate text-secondary-text text-xs">
                              <span id={`${headingId}-${release.id}-v`} className="tabular-nums">
                                {release.version}
                              </span>{" "}
                              · {release.meta}
                            </span>
                          </span>
                          <HoldRing
                            size="sm"
                            captionPlacement="start"
                            tone="neutral"
                            labels={holdLabels("deploy", `${release.name} ${release.version} is live`)}
                            {...roving.getItemProps(release.id)} // one tab stop, arrows between rows
                            // "Hold to deploy", "Web app v2.4.1, ↑ ↓ to move…"
                            aria-describedby={`${headingId}-${release.id} ${headingId}-${release.id}-v ${count > 1 ? hintId : ""}`.trim()}
                            onError={onError}
                            onConfirm={() => deploy([release.id])}
                          >
                            <SendIcon />
                          </HoldRing>
                        </div>
                      </div>
                    </li>
                  ))}
                </ol>

                {/* The bigger act gets the bigger body, at the end of the card, said in full. */}
                <div className="flex flex-wrap items-center gap-x-4 gap-y-3 border-line border-t px-4 py-3">
                  <div className="min-w-0 flex-1 basis-48">
                    <p className="font-medium text-contrast text-sm">Deploy everything</p>
                    <p className="text-secondary-text text-xs">
                      Ships {count} {count === 1 ? "release" : "releases"} to production, one after another.
                    </p>
                  </div>
                  <HoldToConfirm
                    size="sm"
                    tone="neutral"
                    icon={<SendIcon />}
                    labels={holdLabels("deploy all", "Everything is live")}
                    onError={onError}
                    onConfirm={() => deploy(releases.map((r) => r.id))}
                  />
                </div>
              </>
            ) : (
              <div className="flex flex-col items-center gap-3 border-line border-t px-4 pt-6 pb-8 text-center">
                <p className="text-secondary-text text-sm">Everything is live. Nothing left to ship.</p>
                <button
                  type="button"
                  className="btn btn-secondary btn-pill"
                  ref={(el) => {
                    if (el && focusEmpty.current) {
                      focusEmpty.current = false;
                      el.focus();
                    }
                  }}
                  onClick={() => {
                    setReleases(SAMPLES);
                    // The button is about to go: hand focus to the first ring once it's there.
                    requestAnimationFrame(() => roving.focus(SAMPLES[0]?.id ?? ""));
                  }}
                >
                  Queue the samples again
                </button>
              </div>
            )}
          </section>
        </div>

        {/* The demo's own controls: the failure path. */}
        <div className="flex flex-col items-center gap-3">
          <div className="flex flex-wrap items-center justify-center gap-1.5">
            <button type="button" className="chip" aria-pressed={fail} onClick={() => setFail((f) => !f)}>
              Make it fail
            </button>
          </div>
          <InstallCommand name="hold-to-confirm" />
        </div>
      </div>
    </div>
  );
}
