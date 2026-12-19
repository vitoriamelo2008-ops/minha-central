// @vitest-environment jsdom
import { describe, it, expect, afterEach, beforeEach, vi } from "vitest";
import { render, screen, cleanup, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { criarDadosMemoria } from "@/lib/dados-memoria";
import { DadosProvider } from "@/components/DadosProvider";
import { Tela } from "@/telas/agenda/Tela";
import type { Dados } from "@/lib/dados";

beforeEach(() => { vi.useFakeTimers({ toFake: ["Date"] }); vi.setSystemTime(new Date("2026-03-11T15:00:00Z")); }); // quarta, 11/03/2026
afterEach(() => { cleanup(); vi.useRealTimers(); });
const montar = (sub: string, d: Dados = criarDadosMemoria()) => render(<DadosProvider dados={d}><Tela sub={sub} modo="pessoal" /></DadosProvider>);

describe("Semana", () => {
  it("mostra 7 dias a partir da segunda e navega", async () => {
    const u = userEvent.setup();
    montar("semana");
    expect(await screen.findByText("09/03 a 15/03")).toBeTruthy();
    await u.click(screen.getByLabelText("Próxima semana"));
    expect(screen.getByText("16/03 a 22/03")).toBeTruthy();
    await u.click(screen.getByText("Hoje"));
    expect(screen.getByText("09/03 a 15/03")).toBeTruthy();
  });
  it("encaixa tarefa aberta no dia e não oferece de novo", async () => {
    const d = criarDadosMemoria();
    await d.put("tarefas", "a", { texto: "estudar", feito: false, criado: 1 });
    await d.put("tarefas", "b", { texto: "feita", feito: true, criado: 2 });
    await d.put("posts", "p", { titulo: "Reels", status: "ideia" });
    const u = userEvent.setup();
    montar("semana", d);
    const pool = await screen.findByRole("button", { name: /estudar/ });
    expect(screen.queryByRole("button", { name: /feita/ })).toBeNull();
    expect(screen.getByRole("button", { name: /Reels/ })).toBeTruthy();
    await u.click(pool);
    await u.dblClick(screen.getByLabelText(/Colocar aqui em Qua 11\/03/));
    await waitFor(() => expect(d.get("semana")).toHaveLength(1));
    expect(d.get("semana")[0]).toMatchObject({ dia: "2026-03-11", texto: "estudar", tipo: "tarefa", ref: "ta", feito: false });
    await waitFor(() => expect(screen.queryByRole("button", { name: /^(tarefa)?\s*estudar$/ })).toBeNull());
    expect(document.querySelectorAll(".age-pool")).toHaveLength(1);
    expect(screen.queryByLabelText(/Colocar aqui/)).toBeNull();
  });
  it("funciona sem a coleção posts e marca feito / tira do dia", async () => {
    const d = criarDadosMemoria();
    await d.put("semana", "x", { dia: "2026-03-10", texto: "ler", tipo: "outro", feito: false, criado: 1 });
    const u = userEvent.setup();
    montar("semana", d);
    await u.click(await screen.findByRole("checkbox", { name: "Concluir ler" }));
    await waitFor(() => expect(d.byId("semana", "x")?.feito).toBe(true));
    await u.click(screen.getByLabelText("Tirar do dia ler"));
    await waitFor(() => expect(d.get("semana")).toHaveLength(0));
  });
  it("anota direto no dia com Enter", async () => {
    const d = criarDadosMemoria();
    const u = userEvent.setup();
    montar("semana", d);
    await u.type(await screen.findByLabelText("Anotar em Seg 09/03"), "mercado{Enter}");
    await waitFor(() => expect(d.get("semana")).toHaveLength(1));
    expect(d.get("semana")[0]).toMatchObject({ dia: "2026-03-09", tipo: "outro" });
  });
  it("mostra compromissos do dia", async () => {
    const d = criarDadosMemoria();
    await d.put("eventos", "e", { texto: "dentista", dia: "2026-03-12", hora: "14:30" });
    montar("semana", d);
    expect(await screen.findByText("14:30 dentista")).toBeTruthy();
  });
  it("falha ao salvar mostra aviso", async () => {
    const d = criarDadosMemoria();
    d.put = async () => { throw new Error("Não consegui salvar agora"); };
    const u = userEvent.setup();
    montar("semana", d);
    await u.type(await screen.findByLabelText("Anotar em Seg 09/03"), "x{Enter}");
    expect((await screen.findByRole("alert")).textContent).toContain("Não consegui salvar agora");
  });
});

describe("Compromissos", () => {
  it("cria, ordena e separa passados", async () => {
    const d = criarDadosMemoria();
    await d.put("eventos", "1", { texto: "antigo", dia: "2026-03-01", hora: "" });
    await d.put("eventos", "2", { texto: "tarde", dia: "2026-03-20", hora: "15:00" });
    const u = userEvent.setup();
    montar("compromissos", d);
    await screen.findByText("15:00 · tarde");
    await u.type(screen.getByLabelText(/O quê/), "manhã");
    await u.clear(screen.getByLabelText("Dia"));
    await u.type(screen.getByLabelText("Dia"), "2026-03-20");
    await u.type(screen.getByLabelText(/Hora/), "09:00{Enter}");
    await screen.findByText("09:00 · manhã");
    const apagar = screen.getAllByRole("button", { name: /^Apagar / }).map((b) => b.getAttribute("aria-label"));
    expect(apagar.slice(0, 2)).toEqual(["Apagar manhã", "Apagar tarde"]);
    expect(screen.getByText("Passados (1)")).toBeTruthy();
  });
  it("sem texto mostra erro e não salva", async () => {
    const d = criarDadosMemoria();
    const u = userEvent.setup();
    montar("compromissos", d);
    await u.click(await screen.findByRole("button", { name: "Adicionar" }));
    expect((await screen.findByRole("alert")).textContent).toContain("Escreva o compromisso");
    expect(d.get("eventos")).toEqual([]);
  });
  it("apaga", async () => {
    const d = criarDadosMemoria();
    await d.put("eventos", "1", { texto: "x", dia: "2026-03-20" });
    const u = userEvent.setup();
    montar("compromissos", d);
    await u.click(await screen.findByLabelText("Apagar x"));
    await waitFor(() => expect(d.get("eventos")).toHaveLength(0));
  });
});

describe("Mês", () => {
  it("mostra o mês, marca dias com algo e detalha ao tocar", async () => {
    const d = criarDadosMemoria();
    await d.put("eventos", "1", { texto: "prova", dia: "2026-03-18", hora: "08:00" });
    await d.put("semana", "2", { dia: "2026-03-18", texto: "revisar", tipo: "tarefa", feito: false });
    const u = userEvent.setup();
    montar("mes", d);
    expect(await screen.findByText(/março de 2026/)).toBeTruthy();
    const b = await screen.findByRole("button", { name: /^18 de .*1 compromisso, 1 item/ });
    await u.click(b);
    expect(screen.getByText("08:00 · prova")).toBeTruthy();
    expect(screen.getByText("revisar")).toBeTruthy();
    await u.click(screen.getByLabelText("Próximo mês"));
    expect(screen.getByText(/abril de 2026/)).toBeTruthy();
  });
  it("dia livre e adicionar compromisso no dia", async () => {
    const d = criarDadosMemoria();
    const u = userEvent.setup();
    montar("mes", d);
    expect(await screen.findByText("Dia livre.")).toBeTruthy();
    await u.type(screen.getByLabelText("Novo compromisso neste dia"), "yoga{Enter}");
    await waitFor(() => expect(d.get("eventos")).toHaveLength(1));
    expect(d.get("eventos")[0]).toMatchObject({ texto: "yoga", dia: "2026-03-11" });
  });
});

describe("Resumo", () => {
  it("semana vazia mostra zeros e 0%", async () => {
    montar("resumo");
    expect(await screen.findByText("por")).toBeTruthy();
    expect(screen.getAllByText("0 de 0 itens").length).toBe(4);
    expect(screen.queryByText(/NaN/)).toBeNull();
  });
  it("conta só a semana atual", async () => {
    const d = criarDadosMemoria();
    await d.put("semana", "1", { dia: "2026-03-10", texto: "a", tipo: "post", feito: true });
    await d.put("semana", "2", { dia: "2026-03-10", texto: "b", tipo: "tarefa", feito: false });
    await d.put("semana", "3", { dia: "2026-02-01", texto: "velho", tipo: "tarefa", feito: false });
    montar("resumo", d);
    expect(await screen.findByText("1 de 1 item")).toBeTruthy();
    expect(screen.getByText("0 de 1 item")).toBeTruthy();
  });
});

describe("Fechar a semana", () => {
  it("monta o texto local, guarda em semanas e lista as passadas", async () => {
    const d = criarDadosMemoria();
    await d.put("semana", "1", { dia: "2026-03-10", texto: "Reels", tipo: "post", feito: true });
    await d.put("semana", "2", { dia: "2026-03-11", texto: "estudar", tipo: "tarefa", feito: false });
    await d.put("semanas", "2026-03-02", { texto: "Semana antiga", nota: "", em: 1 });
    const u = userEvent.setup();
    montar("fechar", d);
    expect(await screen.findByText("Semana de 02/03")).toBeTruthy();
    await u.type(screen.getByLabelText("Seu resumo"), "foi corrida");
    await u.click(screen.getByRole("button", { name: "Fechar a semana" }));
    const saida = await screen.findByRole("status");
    expect(saida.textContent).toContain("Você concluiu 1 de 2 itens (50%).");
    expect(saida.textContent).toContain("Seu resumo: foi corrida");
    await waitFor(() => expect(d.byId("semanas", "2026-03-09")).toBeTruthy());
    expect(d.byId("semanas", "2026-03-09")?.nota).toBe("foi corrida");
    expect(within(document.body).getByText("Semana de 09/03")).toBeTruthy();
  });
  it("sem itens fecha com texto honesto", async () => {
    const u = userEvent.setup();
    montar("fechar");
    await u.click(await screen.findByRole("button", { name: "Fechar a semana" }));
    expect((await screen.findByRole("status")).textContent).toContain("Nenhum item foi planejado");
  });
});
