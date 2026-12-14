import { expect, test, type Page, type Request } from "@playwright/test";
import { axeViolations } from "../../e2e/axe";
import { watchErrors } from "../../e2e/watchErrors";
import { CHAT_ERRORS, CONNECTION_LOST, SCENE_ERRORS } from "../src/lib/ai/errors";
import { MAX_BODY_CHARS, MAX_MESSAGE_CHARS, MAX_MESSAGES } from "../src/lib/ai/limits";
import { animationsDone, answers, chatAlert, evidence, log, send, waitForAnswer } from "./chat-page";

// FE-08: the failures in the order the mentor's script follows them. The sabotage cases use the
// same ?sabotage= switch a reviewer can add to the live URL. With EVIDENCE_DIR set, they also save
// the Checkpoint 1 screenshots (see evidence() in chat-page.ts).
const userTurns = (page: Page) => log(page).getByRole("listitem").filter({ hasText: "You said:" });

/** Every request the page makes to the chat route, in order. */
function chatRequests(page: Page) {
  const requests: Request[] = [];
  page.on("request", (request) => {
    if (new URL(request.url()).pathname === "/api/chat") requests.push(request);
  });
  return requests;
}

test("no network before sending: a designed error, and Retry sends the same message once it is back", async ({
  page,
  context,
}) => {
  await page.goto("/");
  await context.setOffline(true);
  await send(page, "warm light to read by");

  const alert = chatAlert(page);
  await expect(alert).toContainText(CONNECTION_LOST);
  await expect(alert).toContainText("Retry sends your last message again: “warm light to read by”");
  // Contrast is checked once the banner has finished fading in.
  await animationsDone(page);
  expect(await axeViolations(page)).toEqual([]);
  await evidence(page, "03-offline");

  await context.setOffline(false);
  await alert.getByRole("button", { name: "Retry message" }).click();
  await expect(alert).toBeHidden();
  await waitForAnswer(page);
  await expect(userTurns(page)).toHaveCount(1);
  await expect(answers(page)).toHaveCount(1);
  await expect(answers(page).last()).toContainText("glare on the screen");
});

test("cut mid-stream: the partial answer stays until Retry, and a double click sends one request", async ({ page }) => {
  const requests = chatRequests(page);
  await page.goto("/?sabotage=midstream");
  await send(page, "warm light to read by");

  const alert = chatAlert(page);
  await expect(alert).toContainText(CONNECTION_LOST);
  await waitForAnswer(page);
  // Some words arrived before the cut, the end of the answer did not.
  await expect(answers(page).last()).toContainText("For reading");
  await expect(answers(page).last()).not.toContainText("glare on the screen");
  await evidence(page, "04-midstream");

  await alert.getByRole("button", { name: "Retry message" }).dblclick();
  await expect(alert).toBeHidden();
  await waitForAnswer(page);
  await expect(answers(page).last()).toContainText("glare on the screen");
  await evidence(page, "05-midstream-retried");
  // The partial answer was replaced, the message was not sent twice, and only one retry went out.
  await expect(answers(page)).toHaveCount(1);
  await expect(userTurns(page)).toHaveCount(1);
  const [first, retry] = requests.map((request) => request.postDataJSON() as Record<string, unknown>);
  expect(requests).toHaveLength(2);
  expect(first).toMatchObject({ trigger: "submit-message", sabotage: "midstream" });
  expect(retry).toMatchObject({ trigger: "regenerate-message" });
  expect(retry).not.toHaveProperty("sabotage");
});

test("a stream that closes cleanly before its finish is still a cut, not an answer", async ({ page }) => {
  // How Safari's engine reports the cut above: the body just ends, with no network error. The route
  // replays that ending for the first request only; Retry reaches the real server.
  const sse = (chunks: object[]) => chunks.map((chunk) => `data: ${JSON.stringify(chunk)}\n\n`).join("");
  await page.route(
    "/api/chat",
    (route) =>
      route.fulfill({
        contentType: "text/event-stream",
        headers: { "x-vercel-ai-ui-message-stream": "v1" },
        body: sse([
          { type: "start" },
          { type: "text-start", id: "t" },
          { type: "text-delta", id: "t", delta: "For reading, a warm " },
        ]),
      }),
    { times: 1 },
  );
  await page.goto("/");
  await send(page, "warm light to read by");

  const alert = chatAlert(page);
  await expect(alert).toContainText(CONNECTION_LOST);
  await expect(answers(page).last()).toContainText("For reading, a warm");

  await alert.getByRole("button", { name: "Retry message" }).click();
  await expect(alert).toBeHidden();
  await waitForAnswer(page);
  await expect(answers(page).last()).toContainText("glare on the screen");
  await expect(answers(page)).toHaveCount(1);
  await expect(userTurns(page)).toHaveCount(1);
});

test("rate limited: the 429 says so in words, and Retry recovers", async ({ page }) => {
  const requests = chatRequests(page);
  const statuses = () => Promise.all(requests.map(async (request) => (await request.response())?.status()));
  await page.goto("/?sabotage=429");
  await send(page, "focus for work");

  const alert = chatAlert(page);
  await expect(alert).toContainText(CHAT_ERRORS.rateLimited);
  expect(await statuses()).toEqual([429]);
  await evidence(page, "06-rate-limited");

  await alert.getByRole("button", { name: "Retry message" }).click();
  await waitForAnswer(page);
  await expect(answers(page).last()).toContainText("cool white");
  expect(await statuses()).toEqual([429, 200]);
});

test("malformed JSON from the tool: the scene card shows the designed error, and the chat goes on", async ({
  page,
}) => {
  const errors = watchErrors(page);
  await page.goto("/?sabotage=badjson");
  await send(page, "warm light to read by");

  const answer = answers(page).last();
  await expect(answer.getByRole("alert")).toContainText(SCENE_ERRORS.unreadableInput);
  await waitForAnswer(page);
  await expect(answer).toContainText("broken JSON");
  await expect(chatAlert(page)).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Apply to strip" })).toHaveCount(0);
  await evidence(page, "07-badjson");
  expect(errors).toEqual([]);
});

test("an unknown sabotage value is refused, not ignored", async ({ page, request }) => {
  await page.goto("/?sabotage=everything");
  await send(page, "warm light to read by");
  await expect(chatAlert(page)).toContainText(CHAT_ERRORS.invalidSabotage);

  const response = await request.post("/api/chat", {
    data: { messages: [{ id: "1", role: "user", parts: [{ type: "text", text: "warm" }] }], sabotage: "500" },
  });
  expect(response.status()).toBe(400);
});

test("the route's caps (FE-11): the box stops at the limit, and the route refuses what an edited client sends", async ({
  page,
  request,
}) => {
  await page.goto("/");
  const box = page.getByLabel("Message");
  await box.fill("x".repeat(MAX_MESSAGE_CHARS + 20));
  await expect(box).toHaveValue("x".repeat(MAX_MESSAGE_CHARS));

  const message = (i: number, text = "warm") => ({ id: String(i), role: "user", parts: [{ type: "text", text }] });
  const post = (messages: object[]) => request.post("/api/chat", { data: { messages } });

  const tooLong = await post([message(1, "x".repeat(MAX_MESSAGE_CHARS + 1))]);
  expect(tooLong.status()).toBe(413);
  expect(await tooLong.text()).toBe(CHAT_ERRORS.messageTooLong);

  const tooMany = await post(Array.from({ length: MAX_MESSAGES + 1 }, (_, i) => message(i)));
  expect(tooMany.status()).toBe(413);
  expect(await tooMany.text()).toBe(CHAT_ERRORS.conversationTooLong);

  const tooBig = await request.post("/api/chat", {
    data: { messages: [message(1)], padding: "x".repeat(MAX_BODY_CHARS) },
  });
  expect(tooBig.status()).toBe(413);
});

test("first run: the empty conversation offers examples that fill the message box", async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto("/");
  const examples = page.getByRole("list", { name: "Ideas to start with" }).getByRole("button");
  await expect(examples).toHaveCount(4);
  expect(await axeViolations(page)).toEqual([]);
  await expect(page.getByText("Demo mode: answers come from fixed rules, not AI.")).toBeVisible();
  await evidence(page, "01-empty-state");

  await examples.filter({ hasText: "Something calm that breathes" }).click();
  const box = page.getByLabel("Message");
  await expect(box).toHaveValue("Something calm that breathes");
  await expect(box).toBeFocused();

  await page.getByRole("button", { name: "Send" }).click();
  await waitForAnswer(page);
  await expect(answers(page).last()).toContainText("breathing blue");
  await expect(examples).toHaveCount(0);
  await answers(page).last().getByRole("button", { name: "Apply to strip" }).click();
  await evidence(page, "02-happy-path");
  expect(errors).toEqual([]);
});

type LayoutShift = PerformanceEntry & { value: number; hadRecentInput: boolean };

test("the page loads and an answer with its scene card streams in without layout shift", async ({
  page,
  browserName,
}) => {
  test.skip(browserName !== "chromium", "Only Chromium reports layout-shift entries");
  // From the first paint to the end of the answer: every layout shift not caused by the person's input.
  await page.addInitScript(() => {
    const target = window as unknown as { shift: number };
    target.shift = 0;
    new PerformanceObserver((list) => {
      for (const entry of list.getEntries() as LayoutShift[]) if (!entry.hadRecentInput) target.shift += entry.value;
    }).observe({ type: "layout-shift", buffered: true });
  });
  await page.goto("/");
  await expect(page.getByText("Demo mode: answers come from fixed rules, not AI.")).toBeVisible();
  await send(page, "something calm that breathes");
  await waitForAnswer(page);
  await expect(answers(page).last()).toContainText("breathing blue");

  const shift = await page.evaluate(() => (window as unknown as { shift: number }).shift);
  test.info().annotations.push({ type: "layout shift", description: shift.toFixed(4) });
  // 0.1 is the threshold of a "good" CLS.
  expect(shift).toBeLessThan(0.1);
});
