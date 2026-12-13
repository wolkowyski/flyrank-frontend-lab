import { expect, test, type Page } from "@playwright/test";
import { axeViolations } from "../../e2e/axe";
import { watchErrors } from "../../e2e/watchErrors";

// The server runs with CHAT_MODE=demo (playwright.config.ts): the rule-based engine streams through
// the same route, protocol and stop path as Groq, so these tests are deterministic and free.

const log = (page: Page) => page.getByRole("log", { name: "Conversation with the light designer" });
const answers = (page: Page) => log(page).getByRole("listitem").filter({ hasText: "Light designer said:" });

async function send(page: Page, text: string) {
  await page.getByLabel("Message").fill(text);
  await page.getByRole("button", { name: "Send" }).click();
}

async function waitForAnswer(page: Page) {
  await expect(page.getByRole("button", { name: "Send" })).toBeVisible();
  await expect(log(page)).toHaveAttribute("aria-busy", "false");
}

test("says it is in demo mode, not AI", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByText("Demo mode: answers come from fixed rules, not AI.")).toBeVisible();
});

test("an answer streams in word by word", async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto("/");
  await send(page, "something calm that breathes");

  await expect(log(page).getByText("Thinking")).toBeVisible();
  const answer = answers(page).last();
  await expect(answer).toContainText("Demo mode, not AI");
  const early = (await answer.innerText()).length;
  await expect.poll(async () => (await answer.innerText()).length).toBeGreaterThan(early);

  await waitForAnswer(page);
  await expect(answer).toContainText("brightness under forty percent so it settles the room");
  expect(await axeViolations(page)).toEqual([]);
  expect(errors).toEqual([]);
});

test("Stop keeps the partial answer, frees the input, and the next send works", async ({ page }) => {
  await page.goto("/");
  await send(page, "warm light to read by");
  await expect(answers(page).last()).toContainText("For reading");
  await page.getByRole("button", { name: "Stop" }).click();

  await waitForAnswer(page);
  const partial = await answers(page).last().innerText();
  expect(partial).toContain("For reading");
  expect(partial).not.toContain("glare on the screen");
  // Nothing more arrives after stopping.
  await page.waitForTimeout(800);
  expect(await answers(page).last().innerText()).toBe(partial);

  await send(page, "now a party");
  await waitForAnswer(page);
  await expect(answers(page)).toHaveCount(2);
  await expect(answers(page).last()).toContainText("seven built-in colors");
});

test("Stop before the first word leaves no empty answer behind", async ({ page }) => {
  await page.goto("/");
  await send(page, "warm light to read by");
  await page.getByRole("button", { name: "Stop" }).click();
  await waitForAnswer(page);
  await expect(log(page).getByRole("listitem")).toHaveCount(1);
});

test("the conversation keeps every turn", async ({ page }) => {
  await page.goto("/");
  for (const [message, expected] of [
    ["focus for work", "cool white"],
    ["something calm", "breathing blue"],
    ["party", "seven built-in colors"],
  ] as const) {
    await send(page, message);
    await waitForAnswer(page);
    await expect(answers(page).last()).toContainText(expected);
  }
  await expect(log(page).getByRole("listitem")).toHaveCount(6);
});

test("auto-scroll lets the reader scroll up mid-stream, and Jump to latest brings them back", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 700 });
  await page.goto("/");
  for (const message of ["warm light to read", "focus for work"]) {
    await send(page, message);
    await waitForAnswer(page);
  }
  const atBottom = () => log(page).evaluate((el) => el.scrollHeight - el.scrollTop - el.clientHeight <= 48);
  expect(await atBottom()).toBe(true);

  await send(page, "something calm that breathes");
  await expect(answers(page).last()).toContainText("Demo mode");
  await log(page).evaluate((el) => (el.scrollTop = 0));
  const jump = page.getByRole("button", { name: "Jump to latest" });
  await expect(jump).toBeVisible();

  // Tokens keep arriving, but the reader stays where they scrolled to.
  await waitForAnswer(page);
  expect(await log(page).evaluate((el) => el.scrollTop)).toBe(0);

  await jump.click();
  await expect(jump).toBeHidden();
  await expect.poll(atBottom).toBe(true);
});

test("Enter sends and Shift+Enter adds a line", async ({ page }) => {
  await page.goto("/");
  const box = page.getByLabel("Message");
  await box.fill("warm");
  await box.press("Shift+Enter");
  await box.pressSequentially("light");
  await expect(box).toHaveValue("warm\nlight");
  await box.press("Enter");
  await expect(box).toHaveValue("");
  await expect(log(page).getByText("You said:")).toBeAttached();
});

test("a scene goes through every tool state into a card, and Apply lights the preview", async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto("/");
  await expect(page.getByText("The strip is off.")).toBeVisible();
  await send(page, "something calm that breathes");

  const answer = answers(page).last();
  await expect(answer.getByText("Designing a scene")).toBeVisible();
  await expect(answer.getByText("Building the frames")).toBeVisible();
  await expect(answer.getByText("Scene ready")).toBeVisible();
  await expect(answer.getByRole("table", { name: "Protocol frames" })).toContainText("7E 04 04 F0 00 01 FF 00 EF");
  await waitForAnswer(page);
  await expect(answer).toContainText("breathing blue");

  await answer.getByRole("button", { name: "Apply to strip" }).click();
  await expect(answer.getByText("On the strip now")).toBeVisible();
  await expect(page.getByText("On the strip: Calm breathing, Breathing.")).toBeVisible();
  await expect(page.getByRole("img", { name: "LED strip preview, Calm breathing: Breathing" })).toBeVisible();
  expect(await axeViolations(page)).toEqual([]);
  expect(errors).toEqual([]);
});

test("a failed tool call shows the designed error, and the chat keeps working", async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto("/");
  await send(page, "show me a broken scene");

  const answer = answers(page).last();
  await expect(answer.getByRole("alert")).toContainText("A cross fade needs two colors");
  await expect(answer.getByText("Couldn’t build this scene")).toBeVisible();
  await waitForAnswer(page);
  await expect(answer).toContainText("That is the error state");
  await expect(page.getByRole("button", { name: "Apply to strip" })).toHaveCount(0);
  expect(await axeViolations(page)).toEqual([]);

  await send(page, "warm light to read by");
  await waitForAnswer(page);
  await expect(answers(page).last().getByText("Scene ready")).toBeVisible();
  expect(errors).toEqual([]);
});
