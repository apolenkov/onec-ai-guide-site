// Browser scenarios for the warning-only order example and its no-JavaScript fallback.
import { readFileSync } from "node:fs";

import { expect, type Locator, type Page, test } from "@playwright/test";

import { type OrderCase, parseOrderCases } from "../helpers/order-cases.ts";

// The displayed outcome and warning must match the agreed README decision table.
// These are tests of the browser model, not of a 1C document or its movements.
const { policy, cases } = parseOrderCases(
  readFileSync(new URL("../../examples/order-address/cases.json", import.meta.url), "utf8"),
);
const RESULT = "[data-demo-result]";
const WARNING = "[data-demo-warning]";
const CASE_COUNT = 3;
const PAGE_ACTIONS: Readonly<Record<string, string>> = {
  Провести: "Провести заказ",
  "Записать черновик": "Записать черновик",
};

const SILENT = "Выполнит без предупреждения";
const WARNS = "Предупредит и проведет без подтверждения";

async function answer(demo: Locator, label: string): Promise<void> {
  await demo.getByRole("group", { name: "Что сделает 1С?" }).getByLabel(label).check();
}

function pageAction(action: string): string {
  const mapped = PAGE_ACTIONS[action];
  if (mapped === undefined) throw new Error(`unknown action: ${action}`);
  return mapped;
}

test("the browser example uses the warning-only policy", () => {
  expect(policy).toBe("warning-only");
  expect(cases).toHaveLength(CASE_COUNT);
  for (const row of cases) {
    expect(pageAction(row.action), `unknown action: ${row.action}`).toBeDefined();
    expect(typeof row.warns).toBe("boolean");
  }
});

async function selectDemo(page: Page, address: string, action: string): Promise<Locator> {
  const demo = page.locator(".order-demo");
  await demo.getByRole("group", { name: "Адрес доставки" }).getByLabel(address).check();
  await demo
    .getByRole("group", { name: "Действие менеджера" })
    .getByLabel(pageAction(action))
    .check();
  return demo;
}

async function expectDemoOutcome(demo: Locator, row: OrderCase): Promise<void> {
  // The expected behavior stays hidden until the reader has answered.
  await expect(demo.locator(".demo-result")).toBeHidden();
  await answer(demo, row.warns ? WARNS : SILENT);
  await expect(demo.locator("[data-demo-verdict]")).toHaveText("Верно.");
  // No confirmation or cancel action may be needed to reach the outcome.
  await expect(demo.locator(RESULT)).toHaveText(`${row.outcome}.`);
  await expect(demo.locator(".demo-result")).toHaveAttribute(
    "data-state",
    row.warns ? "warning" : "success",
  );
  await expect(demo.locator(WARNING)).toBeVisible({ visible: row.warns });
  if (row.warns) {
    await expect(demo.locator(WARNING)).toHaveText(
      "Адрес доставки не заполнен. Уточните его перед доставкой.",
    );
    await expect(demo.locator("[data-demo-check]")).toContainText(
      "без дополнительного ответа пользователя",
    );
  }
  await expect(demo.locator(".demo-controls").getByRole("button")).toHaveCount(0);
}

function orderCaseAddresses(row: OrderCase): string[] {
  return row.address === "Любой" ? ["Пустой", "Заполнен"] : [row.address];
}

function registerOrderCaseTests(): void {
  for (const row of cases) {
    for (const address of orderCaseAddresses(row)) {
      test(`${address}, ${row.action}: ${row.outcome}`, async ({ page }) => {
        const demo = await selectDemo(page, address, row.action);
        await expect(demo).toBeVisible();
        await expectDemoOutcome(demo, row);
      });
    }
  }
}

function registerActionChangeTest(): void {
  test("changing the action never leaves a stale warning or waits for an answer", async ({
    page,
  }) => {
    const demo = page.locator(".order-demo");
    const action = demo.getByRole("group", { name: "Действие менеджера" });
    await answer(demo, WARNS);
    await expect(demo.locator(WARNING)).toBeVisible();
    await action.getByLabel("Записать черновик").check();
    await expect(demo.locator(".demo-result")).toBeHidden();
    await answer(demo, SILENT);
    await expect(demo.locator(WARNING)).toBeHidden();
    await expect(demo.locator(RESULT)).toHaveText("Сохраняет черновик без предупреждения.");
    await action.getByLabel("Провести заказ").check();
    await answer(demo, WARNS);
    await expect(demo.locator(WARNING)).toBeVisible();
    await expect(demo.locator(RESULT)).toHaveText(
      "Предупреждает и проводит заказ без подтверждения.",
    );
    await expect(demo.locator(".demo-controls").getByRole("button")).toHaveCount(0);
  });
}

test.describe("order without an address", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("practice.html#experience");
  });

  registerOrderCaseTests();
  registerActionChangeTest();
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
