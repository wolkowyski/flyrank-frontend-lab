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

test("strip bench: only the bytes that change light up", async ({ page }) => {
  // Noted as each light starts: asking which ones are on now would miss them on a slow machine.
  await page.addInitScript(() => {
    const lit: string[] = [];
    Object.assign(window, { lit });
    document.addEventListener("animationstart", (event) => {
      const byte = event.target as HTMLElement;
      if (byte.closest("table")) lit.push(byte.innerText);
    });
  });
  const lit = () =>
    page.evaluate(async () => {
      await new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)));
      return (window as unknown as { lit: string[] }).lit;
    });

  await page.goto("strip-bench/");
  const frames = page.getByRole("region", { name: "Frames the driver sends" });
  await expect(frames).toContainText("Speed 45");
  expect(await lit()).toEqual([]);
  await page.getByRole("slider", { name: "Speed" }).press("ArrowRight");
  await expect(frames).toContainText("Speed 46");
  await expect.poll(lit).toEqual(["2E"]);
});

test("strip bench: the controls work when the 3D view cannot be downloaded", async ({ page }) => {
  await page.route(/\/Scene-[^/]+\.js$/, (route) => route.abort());
  await page.goto("strip-bench/");
  await expect(page.getByRole("alert")).toContainText("The 3D view did not load");
  await page.getByRole("radio", { name: "Direct" }).check();
  await expect(page.getByRole("region", { name: "Frames the driver sends" })).toContainText("Color");
});

test("strip bench: the 3D view turns with the keyboard, and only while it has the focus", async ({ page }) => {
  await page.goto("strip-bench/");
  // A steady color is drawn once, so the picture only changes when the view moves. It is chosen with
  // the keyboard: after a click, the browser does not count the focus as the keyboard's.
  await page.getByRole("radio", { name: "Direct" }).press("Space");
  const view = page.getByRole("application", { name: "3D view of the desk" });
  await view.focus();
  await expect(page.getByText("Arrow keys turn the view")).toBeVisible();

  // The view takes its keys once the scene is in it. Before that, the canvas is empty.
  await expect
    .poll(() =>
      view.evaluate((canvas) => {
        const home = new KeyboardEvent("keydown", { key: "Home", cancelable: true });
        return !canvas.dispatchEvent(home);
      }),
    )
    .toBe(true);
  let start = await view.screenshot();
  await expect
    .poll(async () => {
      const last = start;
      start = await view.screenshot();
      return start.equals(last);
    })
    .toBe(true);
  const atStart = async () => (await view.screenshot()).equals(start);

  const scrolled = await page.evaluate(() => window.scrollY);
  for (const key of ["ArrowLeft", "ArrowLeft", "ArrowDown", "+"]) await page.keyboard.press(key);
  await expect.poll(atStart).toBe(false);
  expect(await page.evaluate(() => window.scrollY)).toBe(scrolled);

  await page.keyboard.press("Home");
  await expect.poll(atStart).toBe(true);

  // Tab goes on to the controls: the view does not keep the keyboard.
  await page.keyboard.press("Tab");
  await expect(view).not.toBeFocused();
  await expect(page.getByText("Arrow keys turn the view")).toBeHidden();
});

test("strip bench: the view loaded with a button takes the focus the button leaves behind", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("strip-bench/");
  await page.getByRole("button", { name: "Load the 3D view" }).press("Enter");
  await expect(page.getByRole("application", { name: "3D view of the desk" })).toBeFocused();
});

test("hero: the picture comes back after the graphics card drops it", async ({ page }) => {
  await page.goto("hero/");
  const root = page.locator(":root");
  await expect(root).toHaveAttribute("data-shader", "running");
  const canvas = page.locator("canvas");
  const loss = await canvas.evaluateHandle((element: HTMLCanvasElement) => {
    const extension = element.getContext("webgl2")?.getExtension("WEBGL_lose_context");
    extension?.loseContext();
    return extension;
  });
  await expect(root).toHaveAttribute("data-shader", "fallback");
  await loss.evaluate((extension) => extension?.restoreContext());
  await expect(root).toHaveAttribute("data-shader", "running");
  expect(await canvas.evaluate((element: HTMLCanvasElement) => element.getContext("webgl2")?.getError())).toBe(0);
});

test("hero: the link home is light on the dark picture", async ({ page }) => {
  // Axe cannot tell what is behind the text on a canvas. The built site once loaded the shared
  // tokens after the page's own styles, and this link was dark on dark.
  await page.goto("hero/");
  await expect(page.getByRole("link", { name: "All pieces" })).toHaveCSS("color", "rgb(242, 245, 243)");
});

test("strip bench: a saved scene survives a reload and brings its settings back", async ({ page }) => {
  await page.goto("strip-bench/");
  await page.getByRole("radio", { name: "Direct" }).check();
  await page.getByRole("textbox", { name: "Scene name" }).fill("Desk lamp");
  await page.getByRole("button", { name: "Save scene" }).click();
  await expect(page.getByRole("status").filter({ hasText: "Saved Desk lamp" })).toBeVisible();

  await page.reload();
  await page.getByRole("radio", { name: "Off" }).check();
  await page.getByRole("button", { name: "Load Desk lamp" }).click();
  await expect(page.getByRole("radio", { name: "Direct" })).toBeChecked();

  await page.getByRole("button", { name: "Delete Desk lamp" }).click();
  await expect(page.getByRole("button", { name: "Load Desk lamp" })).toHaveCount(0);
  await expect(page.getByRole("textbox", { name: "Scene name" })).toBeFocused();
});
