import { expect, test } from "@playwright/test";
import { axeViolations } from "./axe";
import { watchErrors } from "./watchErrors";

const PAGES = [
  { path: "", heading: "Frontend lab" },
  { path: "buttons/", heading: "Buttons with a brain" },
  { path: "hero/", heading: null },
  { path: "strip-bench/", heading: "Strip bench" },
  { path: "playground/", heading: "Accessible components, by hand" },
  { path: "404.html", heading: "This light is off" },
];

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

    for (const colorScheme of ["light", "dark"] as const) {
      test(`has no axe violations at WCAG 2.2 AA, ${colorScheme}`, async ({ page }) => {
        // The strip of the index turns on light by light: axe must read it lit.
        await page.emulateMedia({ colorScheme, reducedMotion: "reduce" });
        await page.goto(path);
        await page.waitForLoadState("networkidle");
        expect(await axeViolations(page)).toEqual([]);
      });
    }

    test("fits the screen without sideways scroll", async ({ page }) => {
      await page.goto(path);
      const spare = await page.evaluate(() => window.innerWidth - document.documentElement.scrollWidth);
      expect(spare).toBeGreaterThanOrEqual(0);
    });
  });
}

test("the hub links to every piece", async ({ page }) => {
  await page.goto("");
  for (const name of [
    "Try the saved scenes",
    "Open Light hunt",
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
