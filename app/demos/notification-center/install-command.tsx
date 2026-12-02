// The install command, as a small read-only field with a Copy button. Same visual family as Mood → UI's prompt bar
// (dark glass, hairline ring, a light that travels around the edge, a bright white button), just much smaller.
import { useEffect, useState } from "react";
import { useHydrated } from "~/lib/useHydrated";
import "./install-command.css";

/** The shadcn registry this site publishes (scripts/build-registry.mjs). The origin is only known in the browser. */
const PATH = "/r/notification-center.json";

export function InstallCommand() {
  const hydrated = useHydrated();
  const command = `npx shadcn@latest add ${hydrated ? window.location.origin : ""}${PATH}`;

  const [copied, setCopied] = useState(false);
  useEffect(() => {
    if (!copied) return;
    const t = setTimeout(() => setCopied(false), 1600);
    return () => clearTimeout(t);
  }, [copied]);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(command);
      setCopied(true);
    } catch {
      window.prompt("Copy the install command:", command); // clipboard blocked: show it to copy by hand
    }
  };

  return (
    <div className="nc-install" data-copied={copied || undefined}>
      <span className="nc-install-prompt" aria-hidden="true">
        $
      </span>
      <input
        className="nc-install-field"
        readOnly
        value={command}
        aria-label="Install command"
        spellCheck={false}
        onFocus={(e) => e.currentTarget.select()}
      />
      <button type="button" className="nc-install-copy" onClick={copy}>
        {copied ? "Copied" : "Copy"}
      </button>
      <span role="status" className="sr-only">
        {copied ? "Install command copied" : ""}
      </span>
    </div>
  );
}
