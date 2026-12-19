// @vitest-environment jsdom
import { describe, it, expect, afterEach } from "vitest";
import { render, screen, cleanup, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { criarDadosMemoria } from "@/lib/dados-memoria";
import { DadosProvider } from "@/components/DadosProvider";
import { VerDepois } from "@/components/VerDepois";
import type { Dados } from "@/lib/dados";

afterEach(cleanup);
const montar = (d: Dados = criarDadosMemoria()) => render(<DadosProvider dados={d}><VerDepois /></DadosProvider>);
const campo = () => screen.getByLabelText("Pra ver depois") as HTMLInputElement;

describe("VerDepois", () => {
  it("vazio mostra a mensagem", async () => {
    montar();
    expect(await screen.findByText("Guarde aqui o que você não quer perder.")).toBeTruthy();
  });
  it("adiciona (mais nova primeiro) e apaga", async () => {
    const u = userEvent.setup();
    montar();
    await u.type(campo(), "primeiro{Enter}");
    await screen.findByText("primeiro");
    await new Promise((r) => setTimeout(r, 5));
    await u.type(campo(), "segundo{Enter}");
    await screen.findByText("segundo");
    const itens = screen.getAllByLabelText(/^Apagar /).map((b) => b.getAttribute("aria-label"));
    expect(itens).toEqual(["Apagar segundo", "Apagar primeiro"]);
    await u.click(screen.getByLabelText("Apagar primeiro"));
    await waitFor(() => expect(screen.queryByText("primeiro")).toBeNull());
  });
  it("aceita até 500 caracteres", async () => {
    const d = criarDadosMemoria();
    const u = userEvent.setup();
    montar(d);
    await u.click(campo());
    await u.paste("b".repeat(700));
    await u.keyboard("{Enter}");
    await waitFor(() => expect(d.get("verdepois")).toHaveLength(1));
    expect(String(d.get("verdepois")[0].texto).length).toBe(500);
  });
  it("falha do banco mostra aviso", async () => {
    const d = criarDadosMemoria();
    d.put = async () => { throw new Error("Não consegui salvar agora"); };
    const u = userEvent.setup();
    montar(d);
    await u.type(campo(), "x{Enter}");
    expect((await screen.findByRole("alert")).textContent).toContain("Não consegui salvar agora");
  });
});
