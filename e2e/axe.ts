import AxeBuilder from "@axe-core/playwright";
import { test, type Page } from "@playwright/test";

/** Axe violations at WCAG 2.2 AA, one readable line each, so a failing test lists them. */
export async function axeViolations(page: Page) {
  // In CI, Playwright's Firefox crashes the page while axe analyzes it (FE-11's cross-browser pass).
  // Axe checks the DOM and computed styles, which Chromium and WebKit already cover; in Firefox the
  // rest of each test still runs, and the skip shows in the report.
  if (page.context().browser()?.browserType().name() === "firefox") {
    test.info().annotations.push({ type: "axe", description: "not run in Firefox" });
    return [];
  }
  const results = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
    .analyze();
  return results.violations.map((v) => `${v.id}: ${v.help} (${v.nodes.length})`);
}
