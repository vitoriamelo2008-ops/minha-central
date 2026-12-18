import { defineConfig } from "@playwright/test";
import fs from "node:fs";

// Testes do login com um Supabase FALSO (porta fechada): provam o bloqueio e as mensagens, sem tocar a conta real.
const chromium = "/opt/pw-browsers/chromium";
export default defineConfig({
  testDir: "tests/login",
  reporter: "list",
  use: {
    baseURL: "http://localhost:3101",
    trace: "off",
    launchOptions: fs.existsSync(chromium) ? { executablePath: chromium, args: ["--no-sandbox"] } : {},
  },
  webServer: {
    command: "npx next dev -p 3101",
    url: "http://localhost:3101/entrar",
    reuseExistingServer: false,
    timeout: 120000,
    env: { NEXT_DIST_DIR: ".next-login", NEXT_PUBLIC_SUPABASE_URL: "http://127.0.0.1:9", NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: "chave-falsa-de-teste" },
  },
});
