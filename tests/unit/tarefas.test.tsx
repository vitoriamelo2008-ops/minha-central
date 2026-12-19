// @vitest-environment jsdom
import { describe, it, expect, afterEach } from "vitest";
import { render, screen, cleanup, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { criarDadosMemoria } from "@/lib/dados-memoria";
import { DadosProvider } from "@/components/DadosProvider";
import { Tarefas } from "@/components/Tarefas";
import type { Dados } from "@/lib/dados";

afterEach(cleanup);
const montar = (d: Dados = criarDadosMemoria()) => render(<DadosProvider dados={d}><Tarefas /></DadosProvider>);
const campo = () => screen.getByLabelText("Nova tarefa") as HTMLInputElement;

describe("Tarefas", () => {
  it("vazio mostra a mensagem", async () => {
    montar();
    expect(await screen.findByText(/Nada por aqui/)).toBeTruthy();
  });
  it("adiciona por clique e por Enter e esvazia o campo", async () => {
    const u = userEvent.setup();
    montar();
    await u.type(campo(), "estudar{Enter}");
    expect(await screen.findByText("estudar")).toBeTruthy();
    expect(campo().value).toBe("");
    await u.type(campo(), "ler");
    await u.click(screen.getByLabelText("Adicionar tarefa"));
    expect(await screen.findByText("ler")).toBeTruthy();
  });
  it("texto só de espaços não cria", async () => {
    const u = userEvent.setup();
    const d = criarDadosMemoria();
    montar(d);
    await u.type(campo(), "   {Enter}");
    expect(d.get("tarefas")).toEqual([]);
  });
  it("corta em 140 caracteres", async () => {
    const d = criarDadosMemoria();
    const u = userEvent.setup();
    montar(d);
    await u.click(campo());
    await u.paste("a".repeat(200));
    await u.keyboard("{Enter}");
    await waitFor(() => expect(d.get("tarefas")).toHaveLength(1));
    expect(String(d.get("tarefas")[0].texto).length).toBe(140);
  });
  it("marcar vira aria-checked e vai para o fim; apagar remove", async () => {
    const u = userEvent.setup();
    montar();
    await u.type(campo(), "a{Enter}");
    await screen.findByText("a");
    await u.type(campo(), "b{Enter}");
    await screen.findByText("b");
    await u.click(screen.getByRole("checkbox", { name: "Concluir a" }));
    await waitFor(() => expect(screen.getByRole("checkbox", { name: "Concluir a" }).getAttribute("aria-checked")).toBe("true"));
    const textos = screen.getAllByRole("checkbox").map((c) => c.getAttribute("aria-label"));
    expect(textos).toEqual(["Concluir b", "Concluir a"]);
    await u.click(screen.getByLabelText("Apagar a"));
    await waitFor(() => expect(screen.queryByText("a")).toBeNull());
  });
  it("duplo clique rápido cria uma só", async () => {
    const d = criarDadosMemoria();
    const u = userEvent.setup();
    montar(d);
    await u.type(campo(), "uma");
    const b = screen.getByLabelText("Adicionar tarefa");
    await u.dblClick(b);
    await waitFor(() => expect(d.get("tarefas")).toHaveLength(1));
  });
  it("falha do banco mostra aviso e não deixa o item", async () => {
    const d = criarDadosMemoria();
    d.put = async () => { throw new Error("Não consegui salvar agora"); };
    const u = userEvent.setup();
    montar(d);
    await u.type(campo(), "x{Enter}");
    expect((await screen.findByRole("alert")).textContent).toContain("Não consegui salvar agora");
    expect(screen.queryByText("x")).toBeNull();
  });
  it("HTML aparece como texto", async () => {
    const u = userEvent.setup();
    montar();
    await u.type(campo(), "<b>x</b>{Enter}");
    expect(await screen.findByText("<b>x</b>")).toBeTruthy();
  });
});
