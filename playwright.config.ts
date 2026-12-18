import { defineConfig } from "@playwright/test";
import fs from "node:fs";

const chromium = "/opt/pw-browsers/chromium";
export default defineConfig({
  testDir: "tests/e2e",
  reporter: "list",
  use: {
    baseURL: "http://localhost:3100",
    trace: "off",
    launchOptions: fs.existsSync(chromium) ? { executablePath: chromium, args: ["--no-sandbox"] } : {},
  },
  webServer: { command: "npm run start -- -p 3100", url: "http://localhost:3100/inicio", reuseExistingServer: true, timeout: 60000 },
});
