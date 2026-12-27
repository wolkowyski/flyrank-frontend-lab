import { expect, test } from "@playwright/test";

// What surrounds every piece: the theme, the strip that goes from one to another, and the index.

const theme = (dark: boolean) => (dark ? "dark" : "light");

test("the theme follows the system until someone chooses, and the choice stays", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "dark" });
  await page.goto("");
  const root = page.locator(":root");
  const button = page.getByRole("button", { name: "Dark mode" });
  await expect(root).toHaveAttribute("data-theme", "dark");
  await expect(button).toHaveAttribute("aria-pressed", "true");

  await button.click();
  await expect(root).toHaveAttribute("data-theme", "light");
  await expect(button).toHaveAttribute("aria-pressed", "false");

  // On another page, drawn by React, the choice wins over the system.
  await page.goto("buttons/");
  await expect(root).toHaveAttribute("data-theme", "light");
  await expect(button).toHaveAttribute("aria-pressed", "false");
});

test("whoever chose dark in my portfolio finds the lab dark, also in a tab that was open", async ({
  page,
  context,
}) => {
  // Same address, same storage: the portfolio writes "theme" too (src/scripts/theme.js there).
  await page.goto("strip-bench/");
  await expect(page.locator(":root")).toHaveAttribute("data-theme", "light");
  const portfolio = await context.newPage();
  await portfolio.goto("");
  await portfolio.evaluate(() => localStorage.setItem("theme", "dark"));
  await expect(page.locator(":root")).toHaveAttribute("data-theme", "dark");
});

for (const dark of [false, true]) {
  test(`the browser never paints the wrong theme first (${theme(dark)})`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: theme(dark) });
    // The theme must be there as soon as there is a body to paint, before any module has run.
    await page.addInitScript(() => {
      new MutationObserver((_, observer) => {
        if (!document.body) return;
        document.documentElement.dataset.early = document.documentElement.dataset.theme ?? "none";
        observer.disconnect();
      }).observe(document, { childList: true, subtree: true });
    });
    await page.goto("light-hunt/");
    await expect(page.locator(":root")).toHaveAttribute("data-early", theme(dark));
  });
}

test("the strip in the bar says where you are and takes you to the next piece", async ({ page }) => {
  await page.goto("buttons/");
  const strip = page.getByRole("navigation", { name: "Pieces" });
  await expect(strip.getByRole("link", { name: "Buttons with a brain" })).toHaveAttribute("aria-current", "page");
  await strip.getByRole("link", { name: "Accessible components" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Accessible components, by hand" })).toBeVisible();
  await expect(strip.getByRole("link", { name: "Accessible components" })).toHaveAttribute("aria-current", "page");
});

test("each of the fifteen lights leads to its assignment", async ({ page }) => {
  await page.goto("");
  const lights = page.getByRole("navigation", { name: "The fifteen assignments" }).getByRole("link");
  await expect(lights).toHaveCount(15);
  for (const light of await lights.all()) {
    const name = (await light.textContent())!.replace(/^.*Week \d+: /, "");
    const row = page.locator((await light.getAttribute("href"))!);
    await expect(row.getByRole("heading", { name, exact: true })).toBeVisible();
  }
});

test("a recording downloads only when it is played, and stops", async ({ page }) => {
  const films: string[] = [];
  page.on("request", (request) => {
    if (/\/buttons-[^/]+\.webp$/.test(request.url()) && !/-(light|dark)-/.test(request.url()))
      films.push(request.url());
  });
  await page.goto("");
  const play = page.getByRole("button", { name: "Play the recording of Buttons with a brain" });
  await play.scrollIntoViewIfNeeded();
  await page.waitForLoadState("networkidle");
  expect(films).toEqual([]);
  await play.click();
  await expect(play).toHaveAttribute("aria-pressed", "true");
  await expect.poll(() => films.length).toBe(1);
  await play.click();
  await expect(play).toHaveAttribute("aria-pressed", "false");
});

test("pressing the theme button twice in a row ends where it started", async ({ page }) => {
  await page.goto("");
  // Both presses land before the first change is painted, as in a double click.
  await page.getByRole("button", { name: "Dark mode" }).evaluate((button: HTMLButtonElement) => {
    button.click();
    button.click();
  });
  await expect(page.locator(":root")).not.toHaveClass(/theme-changing/);
  await expect(page.locator(":root")).toHaveAttribute("data-theme", "light");
  expect(await page.evaluate(() => localStorage.getItem("theme"))).toBe("light");
});

test("a page the browser kept in memory takes the theme chosen since", async ({ page }) => {
  await page.goto("buttons/");
  // Going back can show the page as it was left, without loading it: only this event tells.
  await page.evaluate(() => {
    localStorage.setItem("theme", "dark");
    window.dispatchEvent(new PageTransitionEvent("pageshow", { persisted: true }));
  });
  await expect(page.locator(":root")).toHaveAttribute("data-theme", "dark");
});

test("the browser's own bar takes the chosen theme, not the system's", async ({ page }) => {
  await page.goto("");
  await page.getByRole("button", { name: "Dark mode" }).click();
  await expect(page.locator(":root")).toHaveAttribute("data-theme", "dark");
  const colors = () =>
    page.locator('meta[name="theme-color"]').evaluateAll((all) => all.map((meta) => meta.getAttribute("content")));
  expect(new Set(await colors())).toEqual(new Set(["#121715"]));
  await page.reload();
  expect(new Set(await colors())).toEqual(new Set(["#121715"]));
});

test("the hero stays dark whatever the system or another tab chooses", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "dark" });
  await page.goto("hero/");
  await page.emulateMedia({ colorScheme: "light" });
  await page.evaluate(() => {
    localStorage.setItem("theme", "light");
    window.dispatchEvent(new StorageEvent("storage", { key: "theme", newValue: "light" }));
  });
  await expect(page.getByText("Write a fragment shader and ship it")).toHaveCSS("color", "rgb(162, 170, 164)");
});

test("an address that does not exist leads back to the pieces", async ({ page }) => {
  await page.goto("404.html");
  await expect(page.getByRole("heading", { level: 1, name: "This light is off" })).toBeVisible();
  // GitHub Pages serves it at the address that failed, however deep: a relative link would fail too.
  for (const link of await page.getByRole("main").getByRole("link").all()) {
    expect(await link.getAttribute("href")).toMatch(/^(https:\/)?\//);
  }
  await page.getByRole("link", { name: "Buttons with a brain" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Buttons with a brain" })).toBeVisible();
});

test("a shared link shows its own title and a picture that exists", async ({ page }) => {
  await page.goto("strip-bench/");
  const property = (name: string) => page.locator(`meta[property="og:${name}"]`).getAttribute("content");
  expect(await property("title")).toBe(await page.title());
  expect(await property("url")).toBe("https://wolkowyski.github.io/flyrank-frontend-lab/strip-bench/");
  const picture = new URL((await property("image"))!).pathname.split("/").pop()!;
  expect((await page.request.get(new URL(`../${picture}`, page.url()).toString())).status()).toBe(200);
});
