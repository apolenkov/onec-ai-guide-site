// The installation in a browser: the choice of the system, an address with a system, the pages without JavaScript and
// the copy of commands.
import { expect, test } from "@playwright/test";

const system = "Ваша система";

test("the choice of a system is remembered, and the Mac can be chosen back", async ({ page }) => {
  await page.goto("start.html");
  const choice = page.getByRole("navigation", { name: system });
  await choice.getByRole("link", { name: "Windows" }).click();
  await expect(page).toHaveURL(/\/start-windows\.html$/u);
  await page.goto("start.html");
  await expect(page).toHaveURL(/\/start-windows\.html$/u);
  await choice.getByRole("link", { name: "Mac" }).click();
  await expect(page).toHaveURL(/\/start\.html\?os=mac$/u);
});

test("the arrows of the keyboard move between the systems", async ({ page }) => {
  await page.goto("start.html");
  const choice = page.getByRole("navigation", { name: system });
  await choice.getByRole("link", { name: "Mac" }).focus();
  await page.keyboard.press("ArrowRight");
  await expect(page).toHaveURL(/\/start-debian\.html$/u);
  await expect(choice.getByRole("link", { name: "Debian" })).toBeFocused();
  await page.keyboard.press("ArrowLeft");
  await expect(page).toHaveURL(/\/start\.html\?os=mac$/u);
});

test("an address with a system and a step opens that step there", async ({ page }) => {
  await page.goto("start.html?os=debian#step-3");
  await expect(page).toHaveURL(/\/start-debian\.html#step-3$/u);
  await expect(page.locator("#step-3")).toBeVisible();
  await expect(page.locator("#step-1")).toBeHidden();
});

test("a saved address of the removal opens it in the chosen system", async ({ page }) => {
  await page.goto("start-windows.html");
  await page.goto("start.html#remove");
  await expect(page).toHaveURL(/\/start-windows\.html#remove$/u);
  await expect(page.locator("#remove")).toBeVisible();
});

test.describe("without JavaScript", () => {
  test.use({ javaScriptEnabled: false });

  test("the Mac is open and the two other systems are links", async ({ page }) => {
    await page.goto("start.html?os=windows");
    await expect(page.getByRole("heading", { level: 1 })).toContainText("на Mac");
    const choice = page.getByRole("navigation", { name: system });
    await expect(choice.getByRole("link", { name: "Debian" })).toBeVisible();
    await choice.getByRole("link", { name: "Windows" }).click();
    await expect(page).toHaveURL(/\/start-windows\.html$/u);
  });
});

test("a command of PowerShell is copied without its sign", async ({ page, context }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.goto("start-windows.html");
  await page.getByRole("button", { name: "Скопировать" }).first().click();
  await expect(page.getByRole("status").first()).toHaveText("Скопировано");
  const text = await page.evaluate(() => navigator.clipboard.readText());
  expect(text).toBe("winget install --id Git.Git -e --source winget");
});
