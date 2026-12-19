import { test, expect } from "@playwright/test";
import { ABAS } from "../../src/config/abas";

const telas = [
  { nome: "celular", width: 390, height: 844 },
  { nome: "tablet-em-pe", width: 800, height: 1280 },
  { nome: "tablet-deitado", width: 1280, height: 800 },
];

for (const tela of telas) {
  for (const esquema of ["light", "dark"] as const) {
    test.describe(`${tela.nome} ${esquema}`, () => {
      test.use({ viewport: { width: tela.width, height: tela.height }, colorScheme: esquema });

      for (const aba of ABAS) {
        test(`${aba.id}: sem rolagem lateral e alvos de toque grandes`, async ({ page }) => {
          await page.goto(`/${aba.id}`);
          await expect(page.locator("h1")).toContainText(aba.titulo[0]);
          // mede o estado de repouso: espera terminar as animações de entrada (as infinitas seguem)
          await page.evaluate(() =>
            Promise.all(document.getAnimations().filter((a) => a.effect?.getComputedTiming().iterations !== Infinity).map((a) => a.finished.catch(() => 0))),
          );
          const largura = await page.evaluate(() => [document.documentElement.scrollWidth, innerWidth]);
          expect(largura[0]).toBeLessThanOrEqual(largura[1]);
          const pequenos = await page.evaluate(() =>
            [...document.querySelectorAll<HTMLElement>("a,button,select,textarea,input")]
              .filter((e) => e.getClientRects().length && !e.classList.contains("skip"))
              .map((e) => ({ t: (e.textContent || e.getAttribute("aria-label") || e.tagName).trim().slice(0, 30), h: e.getBoundingClientRect().height }))
              .filter((x) => x.h < 44),
          );
          expect(pequenos).toEqual([]);
          await page.screenshot({ path: `/tmp/claude-0/s/734102179649/scratchpad/shots/${tela.nome}-${esquema}-${aba.id}.png`, fullPage: false });
        });
      }
    });
  }
}

test.describe("navegação", () => {
  test.use({ viewport: { width: 1280, height: 800 } });

  test("Alt+3 leva a Digital", async ({ page }) => {
    await page.goto("/inicio");
    await page.locator("html.pronto").waitFor(); // o menu já está ativo (hidratado)
    await page.keyboard.press("Alt+Digit3");
    await expect(page).toHaveURL(/\/digital$/);
  });

  test("Alt+número dentro de um campo não troca de aba", async ({ page }) => {
    await page.goto("/agentes?aba=pedir");
    await page.locator("#pedido").evaluate((e) => ((e as HTMLTextAreaElement).disabled = false));
    await page.locator("#pedido").focus();
    await page.keyboard.press("Alt+Digit3");
    await expect(page).toHaveURL(/\/agentes/);
  });

  test("rota inexistente cai em Início e sub-aba inválida cai na primeira", async ({ page }) => {
    await page.goto("/inexistente");
    await expect(page).toHaveURL(/\/inicio$/);
    await page.goto("/digital?aba=xx");
    await expect(page.locator('a.subtab[aria-current="page"]')).toHaveText("Pauta");
  });

  test("Finanças alterna Pessoal e Negócios", async ({ page }) => {
    await page.goto("/financas");
    await page.getByRole("link", { name: "Negócios", exact: true }).click();
    await expect(page).toHaveURL(/modo=negocios/);
    await expect(page.locator('a.subtab[aria-current="page"]').first()).toHaveText("Negócios");
  });

  test("Tab mostra foco visível", async ({ page }) => {
    await page.goto("/inicio");
    await page.keyboard.press("Tab");
    await page.keyboard.press("Tab");
    const contorno = await page.evaluate(() => getComputedStyle(document.activeElement!).outlineStyle);
    expect(contorno).not.toBe("none");
  });

  test("tema escuro salvo é aplicado antes da pintura", async ({ page }) => {
    await page.addInitScript(() => localStorage.setItem("central-tema", "dark"));
    await page.goto("/inicio");
    await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  });
});
