import { expect, test } from "@playwright/test";
import { axeViolations } from "./axe";
import { watchErrors } from "./watchErrors";
import fixture from "./fixtures/cma-search.json" with { type: "json" };

// 1x1 transparent PNG: the real images are never requested.
const PIXEL = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==",
  "base64",
);

// Keeps the page off the museum: the API answers from the fixture, the CDN with one pixel.
test.beforeEach(async ({ page }) => {
  await page.route("https://openaccess-api.clevelandart.org/**", (route) => route.fulfill({ json: fixture }));
  await page.route("https://openaccess-cdn.clevelandart.org/**", (route) =>
    route.fulfill({ body: PIXEL, contentType: "image/png" }),
  );
});

test("search, save, reload: the saved work is still there", async ({ page }) => {
  await page.goto("light-hunt/");
  await expect(page.getByRole("heading", { name: "Light picks" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Save Paper Lantern at Dusk" })).toBeVisible();

  await page.getByRole("searchbox", { name: "Search the collection" }).fill("lantern");
  await page.getByRole("button", { name: "Search" }).click();
  await expect(page.getByRole("heading", { name: "Results for “lantern”" })).toBeVisible();

  const save = page.getByRole("button", { name: "Save Paper Lantern at Dusk" });
  await save.click();
  await expect(save).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByRole("button", { name: "Saved (1)" })).toBeVisible();

  await page.reload();
  await page.getByRole("button", { name: "Saved (1)" }).click();
  await expect(page.getByRole("heading", { name: "Saved", exact: true })).toBeVisible();
  await expect(
    page.getByRole("img", { name: "Paper Lantern at Dusk, Utagawa Test (Japanese, 1850-1910)" }),
  ).toBeVisible();
});

test("a query that is too short shows the error linked to the field", async ({ page }) => {
  await page.goto("light-hunt/");
  const field = page.getByRole("searchbox", { name: "Search the collection" });
  await field.fill("a");
  await page.getByRole("button", { name: "Search" }).click();

  await expect(field).toHaveAttribute("aria-invalid", "true");
  await expect(field).toHaveAccessibleDescription("Type at least 2 characters to search.");
});

test("a failed request shows the alert", async ({ page }) => {
  await page.goto("light-hunt/");
  await expect(page.getByRole("button", { name: "Save Paper Lantern at Dusk" })).toBeVisible();

  await page.route("https://openaccess-api.clevelandart.org/**", (route) =>
    route.fulfill({ status: 503, body: "down" }),
  );
  await page.getByRole("searchbox", { name: "Search the collection" }).fill("lantern");
  await page.getByRole("button", { name: "Search" }).click();
  await expect(page.getByRole("alert")).toContainText("The museum search failed (HTTP 503)");
});

test("loads without console errors and with no axe violations at WCAG 2.2 AA", async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto("light-hunt/");
  await expect(page.getByRole("button", { name: "Save Paper Lantern at Dusk" })).toBeVisible();
  await page.waitForLoadState("networkidle");

  expect(await axeViolations(page)).toEqual([]);
  expect(errors).toEqual([]);
});
