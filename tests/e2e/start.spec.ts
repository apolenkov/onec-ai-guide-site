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
    await expect(page).toHaveTitle(/на Mac/u);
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

test("the button at the end of a step opens the next one, and the map follows", async ({
  page,
}) => {
  await page.goto("start.html");
  const marked = page.locator(".stages [aria-current]");
  await expect(marked).toHaveAttribute("href", "#step-1");
  await page.getByRole("link", { name: "Дальше: шаг 2" }).click();
  await expect(page.locator("#step-2")).toBeVisible();
  await expect(page.locator("#step-1")).toBeHidden();
  await expect(marked).toHaveAttribute("href", "#step-2");
  await page.locator("#step-2").locator("xpath=..").locator("summary").first().click();
  await expect(marked).toHaveCount(0);
});

test("the EDT step gives the module of the clone, the Debian one starts in the downloads", async ({
  page,
}) => {
  await page.goto("start-debian.html#step-6");
  const step = page.locator("#step-6");
  await expect(step).toContainText("вставьте исходный модуль");
  await expect(step).toContainText("onec-ai-guide-site/examples/order-address/common-module.bsl");
  await expect(step).toContainText("xdg-user-dir DOWNLOAD");
  await expect(step).toContainText("printf '%s' \"$HOME/Downloads\"");
});

test("the removal of programs stands apart, under its own words", async ({ page }) => {
  await page.goto("start-windows.html#remove");
  const removal = page.locator("#remove");
  await expect(removal.getByRole("group", { name: "Команды" })).toHaveCount(2);
  await expect(removal.getByRole("group", { name: "Команды" }).first()).not.toContainText("winget");
  await expect(removal).toContainText("Только если ставили для курса:");
});

test("step 5 opens the two files first and runs a new order last", async ({ page }) => {
  await page.goto("start.html#step-5");
  const step = page.locator("#step-5");
  await expect(step.getByRole("group", { name: "Команды" })).toContainText(
    "code common-module.bsl form-module.bsl",
  );
  await expect(step.locator(".chain").last()).toContainText(
    /Заказ покупателя.*Создать.*Провести/su,
  );
});

test("on a phone a change keeps its two lines and the copy gives the new one", async ({
  page,
  context,
}) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.setViewportSize({ width: 360, height: 740 });
  await page.goto("start.html#step-3");
  const change = page.locator("#step-3 [data-copy]", {
    has: page.getByRole("group", { name: "test.os" }),
  });
  await change.getByRole("button").click();
  await expect(change.getByRole("status")).toHaveText("Скопировано");
  const text = await page.evaluate(() => navigator.clipboard.readText());
  expect(text).toContain('СтрНайти(Случай, "самовывоз") > 0);');
  expect(text).not.toContain("\n");
  await expect(page.locator("#step-3 .code-whole pre").first()).toHaveCSS("overflow-x", "auto");
});

test("the button to the next step works again after another step was opened by hand", async ({
  page,
}) => {
  await page.goto("start.html");
  const next = page.getByRole("link", { name: "Дальше: шаг 2" });
  await next.click();
  await expect(page.locator("#step-2")).toBeVisible();
  await page.locator("#step-1").locator("xpath=..").locator("summary").first().click();
  await expect(page.locator("#step-2")).toBeHidden();
  await next.click();
  await expect(page.locator("#step-2")).toBeVisible();
});
