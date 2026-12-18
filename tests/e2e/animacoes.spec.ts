import { test, expect } from "@playwright/test";

const seletores = [".awning", ".label", ".st", ".tile", ".card", ".rail .nv[aria-current='page'] svg", ".pix circle"];

test.describe("animações", () => {
  test.use({ viewport: { width: 1280, height: 800 } });

  for (const s of seletores) {
    test(`${s} tem animação`, async ({ page }) => {
      await page.goto("/inicio");
      const nome = await page.locator(s).first().evaluate((e) => getComputedStyle(e).animationName);
      expect(nome).not.toBe("none");
    });
  }

  test("agentes: nós e núcleo da órbita se mexem", async ({ page }) => {
    await page.goto("/agentes");
    for (const s of [".orbit .node", ".orbit .core .st", ".orbit .ring", ".agent"]) {
      const nome = await page.locator(s).first().evaluate((e) => getComputedStyle(e).animationName);
      expect(nome, s).not.toBe("none");
    }
  });

  test("a animação termina com o conteúdo visível", async ({ page }) => {
    await page.goto("/inicio");
    await page.waitForTimeout(2500);
    const opacidade = await page.locator(".tile").first().evaluate((e) => getComputedStyle(e).opacity);
    expect(opacidade).toBe("1");
  });
});

test.describe("movimento reduzido", () => {
  test.use({ viewport: { width: 1280, height: 800 }, reducedMotion: "reduce" });

  test("nada anima quando o aparelho pede menos movimento", async ({ page }) => {
    await page.goto("/agentes");
    const animados = await page.evaluate(() =>
      [...document.querySelectorAll("*")].filter((e) => getComputedStyle(e).animationName !== "none").length,
    );
    expect(animados).toBe(0);
    const opacidade = await page.locator(".agent").first().evaluate((e) => getComputedStyle(e).opacity);
    expect(opacidade).toBe("1");
  });
});
