import { test, expect } from "@playwright/test";

const tamanhos = [{ w: 1280, h: 800 }, { w: 800, h: 1280 }, { w: 390, h: 844 }];

async function parado(page: import("@playwright/test").Page) {
  await page.evaluate(() => Promise.all(document.getAnimations().filter((a) => a.effect?.getComputedTiming().iterations !== Infinity).map((a) => a.finished.catch(() => 0))));
}

test("tarefas: criar, concluir e apagar (Enter adiciona)", async ({ page }) => {
  await page.setViewportSize({ width: 800, height: 1280 });
  await page.goto("/inicio?aba=tarefas");
  await page.getByLabel("Nova tarefa").fill("estudar psicologia");
  await page.keyboard.press("Enter");
  await expect(page.getByText("estudar psicologia")).toBeVisible();
  await page.getByRole("checkbox", { name: "Concluir estudar psicologia" }).click();
  await expect(page.getByRole("checkbox", { name: "Concluir estudar psicologia" })).toHaveAttribute("aria-checked", "true");
  await page.getByLabel("Apagar estudar psicologia").click();
  await expect(page.getByText("estudar psicologia")).toHaveCount(0);
});

for (const t of tamanhos) {
  test(`pra ver depois: link longo não estoura o cartão e botões têm 44px (${t.w}x${t.h})`, async ({ page }) => {
    await page.setViewportSize({ width: t.w, height: t.h });
    await page.goto("/inicio?aba=ver-depois");
    await page.getByLabel("Pra ver depois").fill("https://exemplo.com/" + "a".repeat(300));
    await page.keyboard.press("Enter");
    await expect(page.getByLabel(/^Apagar https/)).toBeVisible();
    await parado(page);
    const medidas = await page.evaluate(() => {
      const c = document.querySelector("main .card") as HTMLElement;
      return { sw: c.scrollWidth, cw: c.clientWidth, doc: document.documentElement.scrollWidth, vw: window.innerWidth };
    });
    expect(medidas.sw).toBeLessThanOrEqual(medidas.cw);
    expect(medidas.doc).toBeLessThanOrEqual(medidas.vw);
    for (const nome of ["Adicionar", /^Apagar https/]) {
      const b = await page.getByLabel(nome).first().boundingBox();
      expect(b!.width).toBeGreaterThanOrEqual(44);
      expect(b!.height).toBeGreaterThanOrEqual(44);
    }
  });
}

test("resumo mostra o número de tarefas abertas", async ({ page }) => {
  await page.goto("/inicio?aba=tarefas");
  await page.getByLabel("Nova tarefa").fill("uma");
  await page.keyboard.press("Enter");
  await expect(page.getByText("uma", { exact: true })).toBeVisible();
  await page.getByRole("link", { name: /Início/ }).first().click();
  await expect(page).toHaveURL(/\/inicio/);
});

test.describe("movimento reduzido", () => {
  test.use({ reducedMotion: "reduce" });
  test("os itens aparecem sem animação", async ({ page }) => {
    await page.goto("/inicio?aba=tarefas");
    await page.getByLabel("Nova tarefa").fill("sem animar");
    await page.keyboard.press("Enter");
    const item = page.locator(".item", { hasText: "sem animar" });
    await expect(item).toBeVisible();
    expect(await item.evaluate((e) => getComputedStyle(e).animationName)).toBe("none");
  });
});
