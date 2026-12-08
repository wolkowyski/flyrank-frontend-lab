import { expect, test } from "@playwright/test";

test("buttons: Send goes through its states and posts the message", async ({ page }) => {
  await page.goto("buttons/");
  await page.getByRole("radio", { name: /always succeed/i }).check();
  await page.getByRole("button", { name: "Send" }).click();
  await expect(page.getByRole("button", { name: "Sending" })).toHaveAttribute("aria-disabled", "true");
  await expect(page.getByText("Can you summarize the last deploy?")).toBeVisible();
  await expect(page.getByRole("button", { name: "Send" })).toBeVisible({ timeout: 5000 });
});

test("playground: the hand-built dialog works with only a keyboard", async ({ page, browserName }) => {
  test.skip(browserName !== "chromium", "Chromium only");
  await page.goto("playground/");
  const own = page.getByRole("region", { name: "Built by hand" });
  const opener = own.getByRole("button", { name: "Copy the link to this piece" });

  await opener.focus();
  await page.keyboard.press("Enter");
  const dialog = page.getByRole("dialog", { name: "Copy the submission link" });
  await expect(dialog.getByRole("textbox", { name: "Link" })).toBeFocused();

  // Shift+Tab from the first field wraps to the last button, and Tab wraps back.
  await page.keyboard.press("Shift+Tab");
  await expect(dialog.getByRole("button", { name: "Copy link" })).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(dialog.getByRole("textbox", { name: "Link" })).toBeFocused();

  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
  await expect(opener).toBeFocused();
});

test("playground: tabs follow the arrow keys", async ({ page }) => {
  await page.goto("playground/");
  const tabs = page.getByRole("tablist", { name: "FlyRank tracks", exact: true });
  await tabs.getByRole("tab", { name: "AI Fluency" }).focus();
  await page.keyboard.press("ArrowLeft");
  await expect(tabs.getByRole("tab", { name: "Frontend" })).toBeFocused();
  await expect(tabs.getByRole("tab", { name: "Frontend" })).toHaveAttribute("aria-selected", "true");
});

test("strip bench: choosing a mode changes the frames table", async ({ page }) => {
  await page.goto("strip-bench/");
  const frames = page.getByRole("region", { name: "Frames the driver sends" });
  const before = await frames.textContent();
  await page.getByRole("radio", { name: "Direct" }).check();
  await expect(frames).not.toHaveText(before ?? "");
});

test("strip bench: a saved scene survives a reload and brings its settings back", async ({ page }) => {
  await page.goto("strip-bench/");
  const scenes = page.getByRole("region", { name: "Saved scenes" });
  await page.getByRole("radio", { name: "Direct" }).check();
  await scenes.getByRole("textbox", { name: "Name this setup" }).fill("Desk lamp");
  await scenes.getByRole("button", { name: "Save scene" }).click();
  await expect(scenes.getByRole("status")).toHaveText("Saved “Desk lamp”.");

  await page.reload();
  await page.getByRole("radio", { name: "Off" }).check();
  await scenes.getByRole("button", { name: "Load Desk lamp" }).click();
  await expect(page.getByRole("radio", { name: "Direct" })).toBeChecked();

  await scenes.getByRole("button", { name: "Delete Desk lamp" }).click();
  await expect(scenes.getByRole("button", { name: "Load Desk lamp" })).toHaveCount(0);
  await expect(scenes.getByRole("textbox", { name: "Name this setup" })).toBeFocused();
});
