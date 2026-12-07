// Every user-facing string, in one place, so a consumer can translate or reword them without touching the component.
// The verb is the one thing that changes per use ("delete", "deploy"), so the defaults are built from it.

export type HoldLabels = {
  /** Shown to a pointer: the gesture is a hold. */
  hold: string;
  /** Shown to a keyboard: there's no hold from a keyboard, it's two presses. */
  press: string;
  /** After the first key press, while it waits for the second. Also announced. */
  armed: string;
  /** While a promise from onConfirm runs: the wait before the check says what it is. Shown and announced. */
  working: string;
  /** Announced when onConfirm succeeds (the button shows a check). */
  done: string;
  /** Shown and announced when onConfirm fails. */
  failed: string;
};

/**
 * holdLabels("delete", "Deleted", "Deleting…") → "Hold to delete", "Press twice to delete", "Press again to delete",
 * "Deleting…", "Deleted", "Couldn't delete".
 */
export const holdLabels = (verb = "confirm", done = "Done", working = "Working…"): HoldLabels => ({
  hold: `Hold to ${verb}`,
  press: `Press twice to ${verb}`,
  armed: `Press again to ${verb}`,
  working,
  done,
  failed: `Couldn't ${verb}`,
});
