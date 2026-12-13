import { expect, test, type Locator, type Page } from "@playwright/test";
import { answers, chatAlert, log, waitForAnswer } from "./chat-page";

// FE-10: the main flow with the keyboard alone, no clicks. Tab order is walked for real, one key
// at a time, so a control that cannot be reached (or a focus that gets lost) fails the test.

async function tabTo(page: Page, target: Locator, key: "Tab" | "Shift+Tab" = "Tab") {
  for (let i = 0; i < 40; i++) {
    await page.keyboard.press(key);
    if (await target.evaluate((el) => el === document.activeElement)) return;
  }
  throw new Error(`${key} never reached the element`);
}

const focusedTag = (page: Page) => page.evaluate(() => document.activeElement?.tagName);

test("keyboard only: pick an idea, send it, apply the scene", async ({ page }) => {
  await page.goto("/");
  const box = page.getByLabel("Message");

  await tabTo(page, page.getByRole("button", { name: "Something calm that breathes" }));
  await page.keyboard.press("Enter");
  await expect(box).toBeFocused();
  await expect(box).toHaveValue("Something calm that breathes");

  await page.keyboard.press("Enter");
  await waitForAnswer(page);
  const apply = answers(page).last().getByRole("button", { name: "Apply to strip" });
  await tabTo(page, apply, "Shift+Tab");
  await page.keyboard.press("Enter");
  await expect(page.getByText("On the strip: Calm breathing, Breathing.")).toBeVisible();
  await expect(apply).toBeFocused();
});

test("keyboard only: Send and Stop are one button, and focus stays on it", async ({ page }) => {
  await page.goto("/");
  const box = page.getByLabel("Message");
  await tabTo(page, box);
  await page.keyboard.type("warm light to read by");

  const send = page.getByRole("button", { name: "Send" });
  await tabTo(page, send);
  await page.keyboard.press("Enter");
  const stop = page.getByRole("button", { name: "Stop" });
  await expect(stop).toBeFocused();
  await expect(answers(page).last()).toContainText("For reading");
  await page.keyboard.press("Enter");
  await waitForAnswer(page);
  expect(await answers(page).last().innerText()).not.toContain("glare on the screen");

  // The box is empty, so Send cannot send, but it keeps the focus instead of dropping it on <body>.
  await expect(send).toBeFocused();
  await expect(send).toHaveAttribute("aria-disabled", "true");
  await page.keyboard.press("Enter");
  await expect(log(page).getByRole("listitem")).toHaveCount(2);

  // And an answer that ends by itself leaves the focus there too.
  await tabTo(page, box, "Shift+Tab");
  await page.keyboard.type("party");
  await tabTo(page, send);
  await page.keyboard.press("Enter");
  await waitForAnswer(page);
  await expect(send).toBeFocused();
  expect(await focusedTag(page)).toBe("BUTTON");
});

test("keyboard only: Retry after an error hands the focus to Stop, not to the page", async ({ page }) => {
  await page.goto("/?sabotage=429");
  const box = page.getByLabel("Message");
  await tabTo(page, box);
  await page.keyboard.type("focus for work");
  await page.keyboard.press("Enter");

  const retry = chatAlert(page).getByRole("button", { name: "Retry message" });
  await tabTo(page, retry, "Shift+Tab");
  await page.keyboard.press("Enter");
  await waitForAnswer(page);
  await expect(answers(page).last()).toContainText("cool white");
  await expect(page.getByRole("button", { name: "Send" })).toBeFocused();
});
