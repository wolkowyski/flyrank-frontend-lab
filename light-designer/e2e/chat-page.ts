import { expect, test, type Page } from "@playwright/test";

// The chat screen as the e2e specs see it, by role and label.

export const log = (page: Page) => page.getByRole("log", { name: "Conversation with the light designer" });
export const answers = (page: Page) => log(page).getByRole("listitem").filter({ hasText: "Light designer said:" });

export async function send(page: Page, text: string) {
  const button = page.getByRole("button", { name: "Send" });
  // WebKit hydrates later than Chrome; text filled before React takes over never reaches its state,
  // so Send stays aria-disabled. Fill again until the chat has seen the text (FE-11).
  await expect(async () => {
    // Cleared first: refilling the same text fires no change React would see.
    await page.getByLabel("Message").clear();
    await page.getByLabel("Message").fill(text);
    await expect(button).toHaveAttribute("aria-disabled", "false", { timeout: 1000 });
  }).toPass();
  await button.click();
}

export async function waitForAnswer(page: Page) {
  await expect(page.getByRole("button", { name: "Send" })).toBeVisible();
  await expect(log(page)).toHaveAttribute("aria-busy", "false");
}

export const chatAlert = (page: Page) => page.getByRole("alert").filter({ hasText: "The designer could not answer." });

/** Waits for entrance animations (not the looping ones, like the thinking dots) to finish. */
export async function animationsDone(page: Page) {
  await page.evaluate(() =>
    Promise.all(
      document
        .getAnimations()
        .filter((a) => a.effect?.getComputedTiming().endTime !== Infinity)
        .map((a) => a.finished.catch(() => undefined)),
    ),
  );
}

/**
 * FE-08 Checkpoint 1 screenshots, only when EVIDENCE_DIR is set:
 * EVIDENCE_DIR=<folder> npx playwright test -c light-designer failures
 */
export async function evidence(page: Page, name: string) {
  const dir = process.env.EVIDENCE_DIR;
  if (!dir) return;
  await animationsDone(page);
  await page.screenshot({ path: `${dir}/${test.info().project.name}-${name}.png`, fullPage: true });
}
