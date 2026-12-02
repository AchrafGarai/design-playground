// Mood → UI: the canvas, the prompt bar, the AI theme being applied (mocked API), and every offline fallback.
import { afterEach, expect, test, vi } from "vitest";
import { commands, page, userEvent } from "vitest/browser";
import { visit } from "./app";

const mockTheme = {
  name: "Ember Keep",
  rationale: "Ember Night base: deep charcoal-brown, molten gold primary.",
  mode: "dark",
  colors: {
    background: "stone-950",
    foreground: "stone-100",
    card: "stone-900",
    cardForeground: "stone-700", // deliberately too faint: the guard must fix it, staying in the palette
    primary: "amber-500",
    primaryForeground: "stone-950",
    secondary: "stone-800",
    secondaryForeground: "stone-100",
    muted: "stone-800",
    mutedForeground: "stone-400",
    accent: "amber-950",
    accentForeground: "amber-200",
    border: "amber-700",
    ring: "amber-500",
  },
  radius: 0.25,
  fontHeading: "cinzel",
  fontBody: "inter",
  shape: "gem",
  border: "double",
  texture: "stone",
  buttonText: "caps",
  source: { id: "workers-ai", label: "Llama 3.3 on Cloudflare" },
};

/** Answers POST /api/theme like the Pages Function would; other requests pass through. Returns the request log. */
function mockThemeApi(respond: () => Response) {
  const requests: unknown[] = [];
  const real = window.fetch.bind(window);
  vi.spyOn(window, "fetch").mockImplementation(async (input, init) => {
    const href = typeof input === "string" ? input : input instanceof URL ? input.href : input.url;
    if (!href.includes("/api/theme")) return real(input, init);
    requests.push(init?.body ? JSON.parse(String(init.body)) : null);
    return respond();
  });
  return requests;
}
const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });

afterEach(() => {
  vi.restoreAllMocks();
});

const card = () => page.getByRole("article", { name: "Sample card" });
const style = (el: Element, prop: keyof CSSStyleDeclaration) => String(getComputedStyle(el)[prop]);

test("a pan/zoom canvas of stock shadcn components and a floating prompt bar", async () => {
  await visit("/p/mood-ui");
  const canvas = page.getByRole("region", { name: /Component canvas/ });
  await expect.element(canvas).toBeVisible();
  await expect.element(card()).toHaveAttribute("data-slot", "card");
  expect(canvas.element().querySelectorAll("[data-slot=card]").length).toBeGreaterThan(10);
  await expect.element(canvas.getByRole("switch").first()).toBeVisible();
  await expect.element(page.getByRole("list", { name: "Suggestions" })).toBeVisible();

  const input = page.getByLabelText("Describe a mood");
  const apply = page.getByRole("button", { name: "Apply" });
  await expect.element(apply).toBeDisabled();
  await input.fill("1920s jazz club, late night rain");
  await expect.element(page.getByText(/6\/40/)).toBeVisible();
  await expect.element(apply).toBeEnabled();

  // Dragging the canvas (middle button works anywhere, like Figma) pans the world; zoom-in scales it.
  const world = canvas.element().firstElementChild as HTMLElement;
  const before = world.style.transform;
  const box = canvas.element().getBoundingClientRect();
  await commands.pointerDown("region", "Component canvas", box.width / 2, box.height - 220, "middle");
  await commands.pointerMove(120, -100, 4, 0);
  await commands.pointerUp();
  await expect.poll(() => world.style.transform).not.toBe(before);
  await page.getByRole("button", { name: "Zoom in" }).click();
  await expect.element(page.getByRole("button", { name: /Fit to screen/ })).not.toHaveTextContent("100%");
});

test("the AI's shadcn config is swapped in and the guard fixes contrast", async () => {
  const errors: string[] = [];
  const onError = (e: ErrorEvent) => errors.push(e.message);
  window.addEventListener("error", onError);
  const sent = mockThemeApi(() => json(200, mockTheme));
  await visit("/p/mood-ui");

  await page.getByLabelText("Describe a mood").fill("dragon fire");
  await page.getByRole("button", { name: "Apply" }).click();
  await expect.poll(() => sent).toEqual([{ mood: "dragon fire" }]);

  const pill = page.getByRole("button", { name: "Ember Keep · Llama 3.3 on Cloudflare" });
  await expect.element(pill).toBeVisible();
  await expect.poll(() => style(card().element(), "backgroundColor")).toBe("rgb(28, 25, 23)"); // stone-900
  await expect.poll(() => style(card().element(), "borderTopLeftRadius")).toBe("16px"); // gem/bevel: a fixed 16px bevel
  await expect
    .poll(() => style(card().element().querySelector("[data-slot=card-title]") as Element, "fontFamily"))
    .toMatch(/Cinzel/);
  // Character switches: gem buttons with spaced capitals, double frames, a stone texture on the cards.
  const theme = document.querySelector(".shadcn-theme") as HTMLElement;
  expect(theme.dataset.shape).toBe("gem");
  const read = card().getByRole("button", { name: "Read" });
  await expect.poll(() => style(read.element(), "textTransform")).toBe("uppercase");
  await expect.poll(() => style(card().element(), "borderTopStyle")).toBe("double");
  await expect.poll(() => style(card().element(), "backgroundImage")).toMatch(/^url\(/);

  await pill.click();
  await expect.element(page.getByText(/Title and body text: .*min 7/)).toBeVisible();
  await expect.element(page.getByText(/gem shape · double border · stone texture/)).toBeVisible();

  // The shadcn config can be read and copied.
  await page.getByRole("button", { name: "shadcn config" }).click();
  await expect
    .poll(() => document.querySelector("pre")?.textContent ?? "")
    .toContain("--primary: #f59e0b; /* amber-500 */");
  expect(document.querySelector("pre")?.textContent).toContain("--radius: 0.25rem;");

  await page.getByRole("button", { name: "Reset to default theme" }).click();
  await expect.element(pill).not.toBeInTheDocument();
  await expect.element(page.getByRole("list", { name: "Suggestions" })).toBeVisible();
  window.removeEventListener("error", onError);
  expect(errors).toEqual([]);
});

test("a failing API shows a clear message and keeps the default theme", async () => {
  mockThemeApi(() => json(500, { error: "Server broke." }));
  await visit("/p/mood-ui");
  await page.getByLabelText("Describe a mood").fill("calm");
  await page.getByRole("button", { name: "Apply" }).click();
  await expect.element(page.getByRole("alert")).toHaveTextContent("Server broke.");
  expect((document.querySelector(".shadcn-theme") as HTMLElement).dataset.themeName).toBe("default");
});

test("rate limited, the theme is built offline with a quiet note", async () => {
  mockThemeApi(() => json(429, { error: "You've reached the AI limit for now. Try again in 9 min.", limited: true }));
  await visit("/p/mood-ui");
  await page.getByLabelText("Describe a mood").fill("calm ocean");
  await page.getByRole("button", { name: "Apply" }).click();
  await expect.element(page.getByRole("status").filter({ hasText: /AI limit.*made offline/ })).toBeVisible();
  await expect.element(page.getByRole("button", { name: "Calm Ocean · Offline generator" })).toBeVisible();
});

test("after 3 AI tries in a session, briefs are built offline without calling the API", async () => {
  const calls = mockThemeApi(() => json(200, mockTheme));
  await visit("/p/mood-ui");
  await expect.element(page.getByText(/3 AI/)).toBeVisible();
  const input = page.getByLabelText("Describe a mood");
  for (const brief of ["dragon fire", "ember night", "gold keep"]) {
    await input.fill(brief);
    await page.getByRole("button", { name: "Apply" }).click();
    await expect.element(page.getByRole("button", { name: /Ember Keep/ })).toBeVisible();
  }
  await expect.element(page.getByText("offline", { exact: true })).toBeVisible();
  await input.fill("calm ocean");
  await page.getByRole("button", { name: "Apply" }).click();
  await expect.element(page.getByRole("status").filter({ hasText: /used your 3 AI tries/ })).toBeVisible();
  await expect.element(page.getByRole("button", { name: "Calm Ocean · Offline generator" })).toBeVisible();
  expect(calls).toHaveLength(3);
});

test("with no API at all, the browser falls back to the offline generator", async () => {
  // Like a plain static host: no /api/theme.
  mockThemeApi(() => new Response("Not found", { status: 404 }));
  await visit("/p/mood-ui");
  await page.getByLabelText("Describe a mood").fill("calm ocean");
  await page.getByRole("button", { name: "Apply" }).click();
  const pill = page.getByRole("button", { name: "Calm Ocean · Offline generator" });
  await expect.element(pill).toBeVisible();
  await pill.click();
  await expect.element(page.getByText(/Sea Glass/)).toBeVisible();
  await userEvent.keyboard("{Escape}");
});
