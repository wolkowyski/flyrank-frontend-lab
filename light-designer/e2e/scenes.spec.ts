import { expect, test, type Page } from "@playwright/test";
import { axeViolations } from "../../e2e/axe";
import { watchErrors } from "../../e2e/watchErrors";
import { animationsDone, answers, send, waitForAnswer } from "./chat-page";

const nav = (page: Page, name: string) => page.getByRole("navigation", { name: "Main" }).getByRole("link", { name });
const shelf = (page: Page) => page.getByRole("list", { name: "Your scenes, one per light" });
const led = (page: Page, name: string) => shelf(page).getByRole("link", { name });

/** Asks the demo for a light and saves its scene from the card. */
async function save(page: Page, message: string) {
  await send(page, message);
  await waitForAnswer(page);
  const answer = answers(page).last();
  await answer.getByRole("button", { name: "Save scene" }).click();
  await expect(answer.getByRole("link", { name: "See your scenes" })).toBeFocused();
  return answer;
}

test("a cross fade shows the colors asked for and the ones the strip can do", async ({ page }) => {
  await page.goto("/");
  await send(page, "a sunset that fades slowly");
  await waitForAnswer(page);
  const answer = answers(page).last();
  await expect(answer.getByText("#ff7a3c to #7b4dff")).toBeVisible();
  // Exact: the answer under the card also says it, in a sentence.
  await expect(answer.getByText("Red to blue", { exact: true })).toBeVisible();
  await animationsDone(page);
  expect(await axeViolations(page)).toEqual([]);
});

test("a saved scene survives a reload, goes back on the strip and can be deleted", async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto("/");
  await save(page, "a sunset that fades slowly");
  const answer = await save(page, "something calm that breathes");
  await answer.getByRole("link", { name: "See your scenes" }).click();

  await expect(page).toHaveURL(/\/scenes\/calm-breathing$/);
  await expect(page.getByText("2 of 8 saved")).toBeVisible();
  await expect(page.getByRole("region", { name: "Calm breathing" })).toBeVisible();
  await page.reload();
  await expect(page.getByRole("region", { name: "Calm breathing" })).toBeVisible();

  await led(page, "Sunset loop").click();
  await expect(page).toHaveURL(/\/scenes\/sunset-loop$/);
  const sunset = page.getByRole("region", { name: "Sunset loop" });
  await expect(sunset.getByRole("table", { name: "Protocol frames" })).toContainText("7E 05 03 93 03 FF FF 00 EF");
  await animationsDone(page);
  expect(await axeViolations(page)).toEqual([]);

  await sunset.getByRole("button", { name: "Apply to strip" }).click();
  await sunset.getByRole("link", { name: "Open the designer" }).click();
  await expect(page.getByRole("img", { name: "LED strip preview, Sunset loop: Cross fade (2 colors)" })).toBeVisible();

  await nav(page, "Scenes").click();
  await led(page, "Sunset loop").click();
  await page.getByRole("button", { name: "Delete Sunset loop" }).click();
  await expect(page.getByText("1 of 8 saved")).toBeVisible();
  const undo = page.getByRole("button", { name: "Undo" });
  await expect(undo).toBeFocused();
  await undo.click();
  await expect(page.getByText("2 of 8 saved")).toBeVisible();
  await expect(led(page, "Sunset loop")).toBeFocused();
  expect(errors).toEqual([]);
});

test("looking at the scenes does not lose the conversation", async ({ page }) => {
  await page.goto("/");
  const answer = await save(page, "something calm that breathes");
  await answer.getByRole("link", { name: "See your scenes" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Saved scenes" })).toBeVisible();
  await nav(page, "Designer").click();
  await expect(page.getByRole("heading", { level: 1, name: "Describe a light" })).toBeVisible();
  await expect(answers(page)).toHaveCount(1);
  await expect(answers(page).last().getByRole("link", { name: "See your scenes" })).toBeVisible();
});

test("the address of a scene this browser does not have says so", async ({ page }) => {
  await page.goto("/scenes/desk-glow");
  await expect(page.getByRole("heading", { level: 2, name: "No scene here" })).toBeVisible();
  await expect(page.getByText("There is no “desk-glow” in this browser.")).toBeVisible();
});
