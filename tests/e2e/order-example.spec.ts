import { readFileSync } from "node:fs";
import { expect, test } from "@playwright/test";

// The displayed outcome and warning must match the agreed README decision table.
// These are tests of the browser model, not of a 1C document or its movements.
const { policy, cases } = JSON.parse(readFileSync(new URL("../../examples/order-address/cases.json", import.meta.url), "utf8"));
const PAGE_ACTIONS = {
  "Провести": "Провести заказ",
  "Записать черновик": "Записать черновик",
};

test("the browser example uses the warning-only policy", () => {
  expect(policy).toBe("warning-only");
  expect(cases).toHaveLength(3);
  for (const row of cases) {
    expect(PAGE_ACTIONS[row.action], `unknown action: ${row.action}`).toBeDefined();
    expect(typeof row.warns).toBe("boolean");
  }
});

test.describe("order without an address", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("practice.html#experience");
  });

  for (const row of cases) {
    for (const address of row.address === "Любой" ? ["Пустой", "Заполнен"] : [row.address]) {
      test(`${address}, ${row.action}: ${row.outcome}`, async ({ page }) => {
        const demo = page.locator(".order-demo");
        await demo.getByRole("group", { name: "Адрес доставки" }).getByLabel(address).check();
        await demo.getByRole("group", { name: "Действие менеджера" }).getByLabel(PAGE_ACTIONS[row.action]).check();

        // No confirmation or cancel action may be needed to reach the outcome.
        await expect(demo.locator("[data-demo-result]")).toHaveText(`${row.outcome}.`);
        await expect(demo.locator(".demo-result")).toHaveAttribute("data-state", row.warns ? "warning" : "success");
        await expect(demo.locator("[data-demo-warning]")).toBeVisible({ visible: row.warns });
        if (row.warns) {
          await expect(demo.locator("[data-demo-warning]")).toHaveText("Адрес доставки не заполнен. Уточните его перед доставкой.");
          await expect(demo.locator("[data-demo-check]")).toContainText("без дополнительного ответа пользователя");
        }
        await expect(demo.getByRole("button")).toHaveCount(0);
      });
    }
  }

  test("changing the action never leaves a stale warning or waits for an answer", async ({ page }) => {
    const demo = page.locator(".order-demo");
    const action = demo.getByRole("group", { name: "Действие менеджера" });
    await expect(demo.locator("[data-demo-warning]")).toBeVisible();
    await action.getByLabel("Записать черновик").check();
    await expect(demo.locator("[data-demo-warning]")).toBeHidden();
    await expect(demo.locator("[data-demo-result]")).toHaveText("Сохраняет черновик без предупреждения.");
    await action.getByLabel("Провести заказ").check();
    await expect(demo.locator("[data-demo-warning]")).toBeVisible();
    await expect(demo.locator("[data-demo-result]")).toHaveText("Предупреждает и проводит заказ без подтверждения.");
    await expect(demo.getByRole("button")).toHaveCount(0);
  });
});

test.describe("without JavaScript", () => {
  test.use({ javaScriptEnabled: false });

  test("the same rule is readable without interactive controls", async ({ page }) => {
    await page.goto("practice.html#experience");
    const fallback = page.locator(".demo-fallback");
    await expect(fallback).toBeVisible();
    await expect(page.locator(".demo-controls")).toBeHidden();
    for (const row of cases) await expect(fallback).toContainText(`${row.outcome}.`);
    await expect(fallback).toContainText("Остальные проверки действуют как прежде.");
  });
});
