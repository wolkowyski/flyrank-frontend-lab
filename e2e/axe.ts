import AxeBuilder from "@axe-core/playwright";
import type { Page } from "@playwright/test";

/** Axe violations at WCAG 2.2 AA, one readable line each, so a failing test lists them. */
export async function axeViolations(page: Page) {
  const results = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
    .analyze();
  return results.violations.map((v) => `${v.id}: ${v.help} (${v.nodes.length})`);
}
