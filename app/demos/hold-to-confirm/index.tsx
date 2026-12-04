// The demo page (pass 2): one holdable button whose onConfirm takes a second (it's "deleting"), a switch to make it
// fail, and a log of what the callbacks reported, newest first.
import { useRef, useState } from "react";
import { HoldToConfirm } from "./hold-to-confirm";

/** Pretend to delete: resolves after `ms`, or rejects if `fail`. */
const fakeDelete = (ms: number, fail: boolean) =>
  new Promise<void>((resolve, reject) => setTimeout(() => (fail ? reject(new Error("Network error")) : resolve()), ms));

export default function Demo() {
  const [fail, setFail] = useState(false);
  const [log, setLog] = useState<{ id: number; text: string }[]>([]);
  const nextId = useRef(0);
  const add = (text: string) => setLog((l) => [{ id: nextId.current++, text }, ...l].slice(0, 4));

  return (
    <div className="flex flex-col items-center gap-4 px-6 pt-20 pb-12 text-center">
      <HoldToConfirm
        onConfirm={async () => {
          add("Deleting…");
          await fakeDelete(1000, fail);
          add("Deleted");
        }}
        onCancel={() => add("Cancelled")}
        onError={(error) => add(`Failed: ${error instanceof Error ? error.message : String(error)}`)}
      >
        Hold to delete
      </HoldToConfirm>

      <label className="flex items-center gap-2 text-sm text-secondary-text">
        <input type="checkbox" checked={fail} onChange={(e) => setFail(e.target.checked)} />
        Make the delete fail
      </label>

      <ol className="text-sm text-secondary-text" aria-live="polite">
        {log.length === 0 ? (
          <li>Press and hold. Drag 40px away to back out.</li>
        ) : (
          log.map((l) => <li key={l.id}>{l.text}</li>)
        )}
      </ol>
    </div>
  );
}
