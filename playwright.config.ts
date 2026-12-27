import { defineConfig, devices } from "@playwright/test";

// Отдельный порт исключает случайное подключение к чужому серверу.
const DEFAULT_PORT = 8731;
// Быстрый и полный прогоны могут работать одновременно на разных портах.
const PORT = Number(process.env.E2E_PORT ?? DEFAULT_PORT);

export default defineConfig({
  testDir: "tests/e2e",
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [["github"], ["list"]] : "list",
  use: {
    baseURL: `http://127.0.0.1:${String(PORT)}/`,
    trace: "retain-on-failure",
    launchOptions: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH
      ? { executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH }
      : {},
  },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  webServer: {
    command: "node scripts/serve.ts",
    url: `http://127.0.0.1:${String(PORT)}/`,
    env: { PORT: String(PORT) },
    reuseExistingServer: false,
  },
});
