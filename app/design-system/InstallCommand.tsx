// The install command, as a small read-only field with a Copy button. Same visual family as Mood → UI's prompt bar
// (dark glass, hairline ring, a light that travels around the edge, a bright white button), just much smaller.
import { useEffect, useState } from "react";
import { useHydrated } from "~/lib/useHydrated";

/** `name`: the registry item (scripts/build-registry.mjs), e.g. "notification-center". The origin is only known in
 *  the browser, so the command is completed after hydration. */
export function InstallCommand({ name }: { name: string }) {
  const hydrated = useHydrated();
  const command = `npx shadcn@latest add ${hydrated ? window.location.origin : ""}/r/${name}.json`;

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
    <div className="install-command" data-copied={copied || undefined}>
      <span className="install-command-prompt" aria-hidden="true">
        $
      </span>
      <input
        className="install-command-field"
        readOnly
        value={command}
        aria-label="Install command"
        spellCheck={false}
        onFocus={(e) => e.currentTarget.select()}
      />
      <button type="button" className="install-command-copy" onClick={copy}>
        {copied ? "Copied" : "Copy"}
      </button>
      <span role="status" className="sr-only">
        {copied ? "Install command copied" : ""}
      </span>
    </div>
  );
}
