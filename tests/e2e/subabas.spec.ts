import { test, expect } from "@playwright/test";
import { ABAS } from "../../src/config/abas";

const tamanhos = [{ n: "celular", w: 390, h: 844 }, { n: "tablet em pé", w: 800, h: 1280 }, { n: "tablet deitado", w: 1280, h: 800 }];

for (const t of tamanhos) {
  test.describe(t.n, () => {
    test.use({ viewport: { width: t.w, height: t.h } });
    for (const aba of ABAS) {
      for (const sub of aba.subs ?? [{ id: "", nome: "única" }]) {
        test(`${aba.id}/${sub.id || "única"}: sem rolagem lateral e alvos >= 44px`, async ({ page }) => {
          const erros: string[] = [];
          page.on("pageerror", (e) => erros.push(e.message));
          await page.goto(`/${aba.id}${sub.id ? `?aba=${sub.id}` : ""}`);
          await expect(page.locator("h1")).toBeVisible();
          await page.evaluate(() => Promise.all(document.getAnimations().filter((a) => a.effect?.getComputedTiming().iterations !== Infinity).map((a) => a.finished.catch(() => 0))));
          const [sw, vw] = await page.evaluate(() => [document.documentElement.scrollWidth, innerWidth]);
          expect(sw).toBeLessThanOrEqual(vw);
          const pequenos = await page.evaluate(() =>
            [...document.querySelectorAll<HTMLElement>("a,button,select,textarea,input")]
              .filter((e) => e.getClientRects().length && !e.classList.contains("skip") && (e as HTMLInputElement).type !== "file" && (e as HTMLInputElement).type !== "hidden")
              .map((e) => ({ t: (e.textContent || e.getAttribute("aria-label") || e.tagName).trim().slice(0, 30), h: Math.round(e.getBoundingClientRect().height) }))
              .filter((x) => x.h < 44),
          );
          expect(pequenos).toEqual([]);
          expect(erros).toEqual([]);
        });
      }
    }
  });
}
