import { defineConfig, devices } from "@playwright/test";

const port = 3200;

export default defineConfig({
  testDir: "e2e",
  // Tests mostly wait, but reaction times are measured, so don't crowd the machine.
  workers: process.env.CI ? 2 : 5,
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  reporter: process.env.CI ? [["github"], ["list"]] : "list",
  use: { baseURL: `http://localhost:${port}`, serviceWorkers: "block" },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"], viewport: { width: 1440, height: 900 } } },
    // Chromium with an iPad's screen and touch.
    {
      name: "ipad",
      use: { ...devices["Desktop Chrome"], viewport: { width: 1180, height: 820 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true },
    },
    // Safari's engine with an iPad's settings. Close to Safari on an iPad, but not the same.
    { name: "webkit", use: { ...devices["iPad Pro 11 landscape"] } },
    { name: "phone", use: { ...devices["Pixel 7"], viewport: { width: 390, height: 844 }, colorScheme: "dark" } },
  ],
  // Tests run against the production build: `npm run build` first.
  webServer: { command: `npx next start -p ${port}`, port, reuseExistingServer: false },
});
