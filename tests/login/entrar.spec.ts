import { test, expect } from "@playwright/test";

test.use({ viewport: { width: 800, height: 1280 } });

test("sem sessão, qualquer aba manda para /entrar e guarda o destino", async ({ page }) => {
  await page.goto("/financas?aba=dividas");
  await expect(page).toHaveURL(/\/entrar\?next=%2Ffinancas%3Faba%3Ddividas/);
  await expect(page.getByLabel("Seu e-mail")).toBeVisible();
});

test("a raiz também pede login", async ({ page }) => {
  await page.goto("/");
  await expect(page).toHaveURL(/\/entrar$/);
});

test("se o envio falhar, mostra aviso amigável e deixa tentar de novo", async ({ page }) => {
  await page.goto("/entrar");
  await page.getByLabel("Seu e-mail").fill("Vic@Exemplo.com ");
  await page.getByRole("button", { name: /Mandar link/ }).click();
  await expect(page.locator("p[role=alert]")).toContainText("Não consegui mandar o link agora");
  await expect(page.getByRole("button", { name: /Mandar link/ })).toBeEnabled();
});

test("link inválido volta para /entrar com aviso, sem erro técnico", async ({ page }) => {
  await page.goto("/auth/confirmar?token_hash=abc&type=magiclink&next=//evil.com");
  await expect(page).toHaveURL(/\/entrar\?erro=link$/);
  await expect(page.locator("p[role=alert]")).toContainText("Esse link não funciona mais");
  await page.goto("/auth/confirmar");
  await expect(page).toHaveURL(/\/entrar\?erro=link$/);
});

test("adesivos e arquivos estáticos abrem sem login", async ({ request }) => {
  const r = await request.get("/adesivos/lua.svg");
  expect(r.status()).toBe(200);
});

test("tela de entrar não tem rolagem lateral e o botão tem 44 px", async ({ page }) => {
  await page.goto("/entrar");
  await page.evaluate(() => Promise.all(document.getAnimations().filter((a) => a.effect?.getComputedTiming().iterations !== Infinity).map((a) => a.finished)));
  const medidas = await page.evaluate(() => ({ sw: document.documentElement.scrollWidth, iw: innerWidth, h: document.querySelector("button[type=submit]")!.getBoundingClientRect().height }));
  expect(medidas.sw).toBeLessThanOrEqual(medidas.iw);
  expect(medidas.h).toBeGreaterThanOrEqual(44);
  await page.screenshot({ path: "/tmp/claude-0/s/734102179649/scratchpad/shots/entrar.png" });
});

test("link padrão do Supabase (callback) inválido volta para /entrar com aviso", async ({ page }) => {
  await page.goto("/auth/callback?code=codigo-falso&next=//evil.com");
  await expect(page).toHaveURL(/\/entrar\?erro=link$/);
  await expect(page.locator("p[role=alert]")).toContainText("Esse link não funciona mais");
  await page.goto("/auth/callback");
  await expect(page).toHaveURL(/\/entrar\?erro=link$/);
});
