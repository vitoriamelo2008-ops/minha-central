// @vitest-environment jsdom
import { describe, it, expect, afterEach } from "vitest";
import { render, screen, cleanup, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { criarDadosMemoria } from "@/lib/dados-memoria";
import { DadosProvider } from "@/components/DadosProvider";
import { Tela } from "@/telas/leituras/Tela";
import { hojeSP } from "@/lib/leituras";
import type { Dados } from "@/lib/dados";

afterEach(cleanup);
const montar = (d: Dados) => render(<DadosProvider dados={d}><Tela sub="" modo="pessoal" /></DadosProvider>);
const semear = async (d: Dados, extra: Record<string, unknown> = {}) =>
  d.put("livros", "L1", { titulo: "Livro Azul", autor: "Fulana", paginas: 100, lidas: 0, status: "lendo", tipo: "lazer", ...extra });

describe("Leituras (tela)", () => {
  it("estado vazio", async () => {
    montar(criarDadosMemoria());
    expect(await screen.findByText(/estante está vazia/)).toBeTruthy();
  });

  it("registra páginas, sobe lidas e mostra no cartão do dia", async () => {
    const d = criarDadosMemoria();
    await semear(d);
    const u = userEvent.setup();
    montar(d);
    await u.type(await screen.findByLabelText("Páginas"), "12{Enter}");
    await waitFor(() => expect(d.byId("livros", "L1")?.lidas).toBe(12));
    expect(d.get("leituras")[0]).toMatchObject({ dia: hojeSP(), livro: "L1", paginas: 12 });
    expect(await screen.findByText("Hoje: 12 de 10 páginas")).toBeTruthy();
  });

  it("última página vira 'lido' e apagar o registro desfaz", async () => {
    const d = criarDadosMemoria();
    await semear(d, { lidas: 90 });
    const u = userEvent.setup();
    montar(d);
    await u.type(await screen.findByLabelText("Páginas"), "50{Enter}");
    await waitFor(() => expect(d.byId("livros", "L1")?.status).toBe("lido"));
    expect(d.byId("livros", "L1")).toMatchObject({ lidas: 100, fim: hojeSP() });
    expect(d.get("leituras")[0].paginas).toBe(10);
    await u.click(await screen.findByLabelText(/^Apagar registro de 10 páginas/));
    await waitFor(() => expect(d.byId("livros", "L1")).toMatchObject({ lidas: 90, status: "lendo" }));
    expect(d.get("leituras")).toHaveLength(0);
  });

  it("rejeita páginas inválidas e capa não http(s)", async () => {
    const d = criarDadosMemoria();
    await semear(d);
    const u = userEvent.setup();
    montar(d);
    await u.type(await screen.findByLabelText("Páginas"), "abc{Enter}");
    expect((await screen.findByRole("alert")).textContent).toMatch(/número/);
    expect(d.get("leituras")).toHaveLength(0);
    await u.type(screen.getByLabelText("Título"), "Outro");
    await u.type(screen.getByLabelText(/Link da capa/), "javascript:alert(1)");
    await u.click(screen.getByRole("button", { name: "Adicionar" }));
    await waitFor(() => expect(screen.getByRole("alert").textContent).toMatch(/http/));
    expect(d.get("livros")).toHaveLength(1);
  });

  it("sem capa mostra a inicial; meta 0 vira 1 sem quebrar", async () => {
    const d = criarDadosMemoria();
    await semear(d);
    await d.put("notas", "leitura", { metaDia: 0, metaAno: 0 });
    montar(d);
    expect((await screen.findAllByRole("img", { name: "Capa de Livro Azul" }))[0].textContent).toBe("L");
    expect(screen.getByText("Hoje: 0 de 1 páginas")).toBeTruthy();
  });

  it("salva metas", async () => {
    const d = criarDadosMemoria();
    const u = userEvent.setup();
    montar(d);
    await u.type(await screen.findByLabelText(/Páginas por dia/), "25{Enter}");
    await waitFor(() => expect(d.byId("notas", "leitura")?.metaDia).toBe(25));
  });
});
