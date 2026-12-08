import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

const PAGES = [
  { path: "", heading: "Frontend lab" },
  { path: "buttons/", heading: "Buttons with a brain" },
  { path: "hero/", heading: null },
  { path: "strip-bench/", heading: "Strip bench" },
  { path: "playground/", heading: "Accessible components, by hand" },
];

/** Collects console errors and uncaught exceptions for the whole test. */
function watchErrors(page: Page) {
  const errors: string[] = [];
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  page.on("pageerror", (error) => errors.push(error.message));
  return errors;
}

for (const { path, heading } of PAGES) {
  test.describe(`/${path}`, () => {
    test("loads without console errors", async ({ page }) => {
      const errors = watchErrors(page);
      const response = await page.goto(path);
      expect(response?.status()).toBe(200);
      if (heading) await expect(page.getByRole("heading", { level: 1 })).toContainText(heading);
      await page.waitForLoadState("networkidle");
      expect(errors).toEqual([]);
    });

    test("has no axe violations at WCAG 2.2 AA", async ({ page }) => {
      await page.goto(path);
      await page.waitForLoadState("networkidle");
      const results = await new AxeBuilder({ page })
        .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
        .analyze();
      expect(results.violations.map((v) => `${v.id}: ${v.help} (${v.nodes.length})`)).toEqual([]);
    });
  });
}

test("the hub links to every piece", async ({ page }) => {
  await page.goto("");
  for (const name of [
    "Try the saved scenes",
    "Open the playground",
    "Open the buttons",
    "Open the bench",
    "Open the hero",
  ]) {
    const link = page.getByRole("link", { name });
    const href = await link.getAttribute("href");
    const response = await page.request.get(new URL(href ?? "", page.url()).toString());
    expect(response.status(), name).toBe(200);
  }
});
