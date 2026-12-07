// EVERY USER-FACING STRING, in one place so a consumer can translate or reword them without touching the component.
// The verb is the one thing that changes per use ("delete", "archive", "leave"), so the defaults are built from it.

export type HoldLabels = {
  /** Shown to a pointer: the gesture is a hold. */
  hold: string;
  /** Shown to a keyboard (fork 2): there's no hold from a keyboard, it's two presses. */
  press: string;
  /** After the first key press, while it waits for the second. Also announced (fork 5). */
  armed: string;
  /** Announced when onConfirm succeeds (the button shows a check). */
  done: string;
  /** Shown and announced when onConfirm fails. */
  failed: string;
};

/**
 * The default labels for a verb, and optionally what to say once it's done:
 * holdLabels("delete", "Deleted") → "Hold to delete", "Press twice to delete", "Press again to delete", "Deleted",
 * "Couldn't delete".
 */
export const holdLabels = (verb = "confirm", done = "Done"): HoldLabels => ({
  hold: `Hold to ${verb}`,
  press: `Press twice to ${verb}`,
  armed: `Press again to ${verb}`,
  done,
  failed: `Couldn't ${verb}`,
});
