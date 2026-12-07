// Hold to confirm's defaults, as someone installing it gets them: no theme prop means the shadcn theme, so the
// button follows the project's own variables. (The playground's demo opts into theme="portfolio"; browser-tested.)
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { expect, test } from "vitest";
import { HoldRing, HoldToConfirm } from "../../app/demos/hold-to-confirm/hold-to-confirm";

const onConfirm = () => {};

test("the bar and the ring default to the shadcn theme", () => {
  expect(renderToStaticMarkup(createElement(HoldToConfirm, { onConfirm }))).toContain('data-hold-theme="shadcn"');
  // biome-ignore lint/correctness/noChildrenProp: a .ts test has no JSX; the ring requires its icon as children
  const ring = createElement(HoldRing, { onConfirm, children: "x" });
  expect(renderToStaticMarkup(ring)).toContain('data-hold-theme="shadcn"');
});

test("the playground's theme is opt-in", () => {
  const html = renderToStaticMarkup(createElement(HoldToConfirm, { onConfirm, theme: "portfolio" }));
  expect(html).toContain('data-hold-theme="portfolio"');
});
