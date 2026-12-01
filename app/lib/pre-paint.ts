/**
 * Applied before first paint: the saved/OS theme (no flash of the wrong theme) and ?view=full (no flash of the
 * shell chrome, see app.css). Inlined into <head> by root.tsx as a string, and called directly by the browser tests,
 * so both run the same code. Keep it self-contained (no imports, no outer variables): it is serialised with
 * Function#toString.
 */
export function applyPrePaint(search?: string) {
  const d = document.documentElement;
  try {
    const t = localStorage.getItem("theme");
    d.classList.toggle("dark", t ? t === "dark" : matchMedia("(prefers-color-scheme: dark)").matches);
  } catch {}
  try {
    const q = new URLSearchParams(search === undefined ? location.search : search);
    if (q.get("view") === "full") d.dataset.view = "full";
  } catch {}
}

export const prePaintScript = `(${applyPrePaint.toString()})()`;
