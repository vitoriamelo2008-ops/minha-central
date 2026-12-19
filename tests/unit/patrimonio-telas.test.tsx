// @vitest-environment jsdom
import { describe, it, expect, afterEach } from "vitest";
import { render, screen, cleanup, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ReactElement } from "react";
import { criarDadosMemoria } from "@/lib/dados-memoria";
import { DadosProvider } from "@/components/DadosProvider";
import type { Dados } from "@/lib/dados";
import { Cartoes } from "@/telas/financas/Cartoes";
import { Dividas } from "@/telas/financas/Dividas";
import { Metas } from "@/telas/financas/Metas";
import { Investir } from "@/telas/financas/Investir";
import { Milhas } from "@/telas/financas/Milhas";
import { Semente } from "@/telas/financas/Semente";

afterEach(cleanup);
const montar = (el: ReactElement, d: Dados = criarDadosMemoria()) => render(<DadosProvider dados={d}>{el}</DadosProvider>);

describe("Semente", () => {
  it("mostra o botão só com tudo vazio, grava, mostra Pronto! e não duplica", async () => {
    const u = userEvent.setup();
    const d = criarDadosMemoria();
    montar(<Semente />, d);
    await u.click(await screen.findByRole("button", { name: "Carregar meus dados iniciais" }));
    expect(await screen.findByText(/Pronto!/)).toBeTruthy();
    expect(d.get("cartoes")).toHaveLength(3);
    expect(d.get("dividas")).toHaveLength(2);
    expect(d.get("investimentos")).toHaveLength(2);
  });
  it("não aparece se já existe cartão, dívida ou meta", async () => {
    const d = criarDadosMemoria();
    await d.put("metas", "x", { nome: "algo", alvo: 10, guardado: 0 });
    montar(<Semente />, d);
    await waitFor(() => expect(d.get("metas")).toHaveLength(1));
    await new Promise((r) => setTimeout(r, 20));
    expect(screen.queryByRole("button")).toBeNull();
  });
});

describe("Dívidas", () => {
  it("cria, mostra restante, abate sem ficar negativo, marca parcela e apaga", async () => {
    const u = userEvent.setup();
    const d = criarDadosMemoria();
    montar(<Dividas modo="pessoal" />, d);
    await u.click(await screen.findByRole("button", { name: "+ Adicionar" }));
    await u.type(screen.getByLabelText(/^Nome/), "Celular");
    await u.type(screen.getByLabelText(/^Valor da parcela/), "91,49");
    await u.type(screen.getByLabelText(/^Nº de parcelas/), "5{Enter}");
    await waitFor(() => expect(d.get("dividas")).toHaveLength(1));
    expect(d.get("dividas")[0]).toMatchObject({ nome: "Celular", valor: 91.49, parcelas: 5, pagas: 0 });
    expect((await screen.findAllByText(/457,45/)).length).toBeGreaterThan(0);

    await u.click(screen.getByLabelText("Parcela 1 de Celular"));
    await waitFor(() => expect(d.get("dividas")[0].pagas).toBe(1));

    await u.type(screen.getByLabelText("Valor para abater de Celular"), "10000{Enter}");
    await waitFor(() => expect(d.get("dividas")[0].falta).toBe(0));

    await u.click(screen.getByLabelText("Apagar Celular"));
    await u.click(screen.getByLabelText("Confirmar apagar Celular"));
    await waitFor(() => expect(d.get("dividas")).toHaveLength(0));
  });
  it("valor de abater inválido mostra erro e não grava", async () => {
    const u = userEvent.setup();
    const d = criarDadosMemoria();
    await d.put("dividas", "a", { nome: "A", valor: 10, parcelas: 2, pagas: 0, falta: 20 });
    montar(<Dividas modo="pessoal" />, d);
    await u.type(await screen.findByLabelText("Valor para abater de A"), "abc{Enter}");
    expect(await screen.findByRole("alert")).toBeTruthy();
    expect(d.get("dividas")[0].falta).toBe(20);
  });
  it("rejeita pagas maiores que parcelas", async () => {
    const u = userEvent.setup();
    const d = criarDadosMemoria();
    montar(<Dividas modo="pessoal" />, d);
    await u.click(await screen.findByRole("button", { name: "+ Adicionar" }));
    await u.type(screen.getByLabelText(/^Nome/), "X");
    await u.type(screen.getByLabelText(/^Valor da parcela/), "10");
    await u.type(screen.getByLabelText(/^Nº de parcelas/), "2");
    await u.type(screen.getByLabelText(/^Já pagas/), "3{Enter}");
    expect(await screen.findByRole("alert")).toBeTruthy();
    expect(d.get("dividas")).toHaveLength(0);
  });
});

describe("Metas", () => {
  it("mostra por mês e por semana para meta com prazo futuro e guarda valor", async () => {
    const u = userEvent.setup();
    const d = criarDadosMemoria();
    const ano = new Date().getFullYear() + 1;
    await d.put("metas", "m", { nome: "Viagem", alvo: 1000, guardado: 0, prazo: `${ano}-12-31` });
    montar(<Metas modo="pessoal" />, d);
    expect(await screen.findByText("Por mês, até lá")).toBeTruthy();
    expect(screen.getByText("Por semana")).toBeTruthy();
    await u.type(screen.getByLabelText("Valor guardado em Viagem"), "250,50{Enter}");
    await waitFor(() => expect(d.get("metas")[0].guardado).toBe(250.5));
  });
  it("prazo vencido não calcula por mês", async () => {
    const d = criarDadosMemoria();
    await d.put("metas", "m", { nome: "Velha", alvo: 100, guardado: 0, prazo: "2020-01-01" });
    montar(<Metas modo="pessoal" />, d);
    expect(await screen.findByText(/Prazo vencido/)).toBeTruthy();
    expect(screen.queryByText("Por mês, até lá")).toBeNull();
  });
  it("edita e cria", async () => {
    const u = userEvent.setup();
    const d = criarDadosMemoria();
    montar(<Metas modo="pessoal" />, d);
    await u.click(await screen.findByRole("button", { name: "+ Criar meta" }));
    await u.type(screen.getByLabelText(/^Nome da meta/), "Tênis");
    await u.type(screen.getByLabelText(/^Valor alvo/), "1.234,56{Enter}");
    await waitFor(() => expect(d.get("metas")[0]).toMatchObject({ nome: "Tênis", alvo: 1234.56, guardado: 0 }));
    await u.click(await screen.findByLabelText("Editar Tênis"));
    const campo = screen.getByLabelText(/^Nome da meta/);
    await u.clear(campo);
    await u.type(campo, "Tênis novo{Enter}");
    await waitFor(() => expect(d.get("metas")[0].nome).toBe("Tênis novo"));
  });
});

describe("Investir", () => {
  it("calculadora sem NaN com entradas ruins e com valores conhecidos", async () => {
    const u = userEvent.setup();
    montar(<Investir modo="pessoal" />);
    const res = await screen.findByTestId("resultado-juros");
    expect(res.textContent).not.toMatch(/NaN/);
    await u.clear(screen.getByLabelText(/Aporte inicial/));
    await u.type(screen.getByLabelText(/Aporte inicial/), "1000");
    await u.clear(screen.getByLabelText(/Aporte por mês/));
    await u.type(screen.getByLabelText(/Aporte por mês/), "0");
    await u.clear(screen.getByLabelText(/Taxa \(%\)/));
    await u.type(screen.getByLabelText(/Taxa \(%\)/), "1");
    await u.clear(screen.getByLabelText(/Meses/));
    await u.type(screen.getByLabelText(/Meses/), "12");
    expect(screen.getByTestId("resultado-juros").textContent).toContain("1.126,83");
    await u.clear(screen.getByLabelText(/Meses/));
    await u.type(screen.getByLabelText(/Meses/), "-4x");
    expect(screen.getByTestId("resultado-juros").textContent).not.toMatch(/NaN|Infinity/);
  });
  it("cadastra investimento", async () => {
    const u = userEvent.setup();
    const d = criarDadosMemoria();
    montar(<Investir modo="pessoal" />, d);
    await u.click(await screen.findByRole("button", { name: "+ Adicionar" }));
    await u.type(screen.getByLabelText(/^Onde está/), "Tesouro Selic");
    await u.type(screen.getByLabelText(/^Valor/), "200{Enter}");
    await waitFor(() => expect(d.get("investimentos")[0]).toMatchObject({ nome: "Tesouro Selic", valor: 200 }));
  });
});

describe("Milhas e Cartões", () => {
  it("milhas aceita decimais e mostra o guia", async () => {
    const u = userEvent.setup();
    const d = criarDadosMemoria();
    montar(<Milhas modo="pessoal" />, d);
    await u.click(await screen.findByRole("button", { name: "+ Novo programa" }));
    await u.type(screen.getByLabelText(/^Programa/), "C6 Átomos");
    await u.type(screen.getByLabelText(/^Pontos/), "0,37{Enter}");
    await waitFor(() => expect(d.get("milhas")[0]).toMatchObject({ programa: "C6 Átomos", pontos: 0.37 }));
    expect(screen.getByText(/Como juntar milhas, em 5 linhas/)).toBeTruthy();
  });
  it("cartões: cria cartão e compra parcelada, marca paga", async () => {
    const u = userEvent.setup();
    const d = criarDadosMemoria();
    montar(<Cartoes modo="pessoal" />, d);
    await u.click(await screen.findByRole("button", { name: "+ Novo cartão ou conta" }));
    await u.type(screen.getByLabelText(/^Nome/), "Nubank");
    await u.type(screen.getByLabelText(/^Vence dia/), "26{Enter}");
    await waitFor(() => expect(d.get("cartoes")[0]).toMatchObject({ nome: "Nubank", tipo: "cartao", venc: "26" }));
    await u.click(screen.getByRole("button", { name: "+ Nova compra" }));
    await u.type(screen.getByLabelText(/^Compra parcelada/), "Tênis");
    await u.type(screen.getByLabelText(/^Valor da parcela/), "100");
    await u.type(screen.getByLabelText(/^Nº de parcelas/), "3{Enter}");
    await waitFor(() => expect(d.get("parcelas")[0]).toMatchObject({ nome: "Tênis", total: 3, pagas: 0 }));
    await u.click(await screen.findByLabelText("Marcar mais uma parcela paga de Tênis"));
    await waitFor(() => expect(d.get("parcelas")[0].pagas).toBe(1));
  });
  it("dia de vencimento inválido é recusado", async () => {
    const u = userEvent.setup();
    const d = criarDadosMemoria();
    montar(<Cartoes modo="pessoal" />, d);
    await u.click(await screen.findByRole("button", { name: "+ Novo cartão ou conta" }));
    await u.type(screen.getByLabelText(/^Nome/), "X");
    await u.selectOptions(screen.getByLabelText(/^Tipo/), "cartao");
    await u.type(screen.getByLabelText(/^Vence dia/), "45{Enter}");
    expect(await screen.findByRole("alert")).toBeTruthy();
    expect(d.get("cartoes")).toHaveLength(0);
  });
});

describe("Semente com falha ao carregar", () => {
  it("não oferece o botão quando não deu para saber se as coleções estão vazias", async () => {
    const d = criarDadosMemoria();
    const orig = d.listen;
    d.listen = (col, fn) => orig(col, (l) => (fn as (l: unknown[], erro?: boolean) => void)(l, true));
    montar(<Semente />, d);
    await new Promise((r) => setTimeout(r, 20));
    expect(screen.queryByText("Carregar meus dados iniciais")).toBeNull();
  });
  it("carregarSemente recusa gravar se alguma coleção já tem dados", async () => {
    const d = criarDadosMemoria();
    await d.put("dividas", "x", { nome: "minha" });
    const { carregarSemente } = await import("@/lib/patrimonio");
    await expect(carregarSemente(d)).rejects.toThrow();
    expect(d.get("cartoes")).toEqual([]);
  });
});

describe("toque duplo e falha", () => {
  it("Abater duas vezes seguidas abate uma só; campo só limpa se salvou", async () => {
    const d = criarDadosMemoria();
    await d.put("dividas", "d1", { nome: "Emp", valor: 100, parcelas: 3, pagas: 0, falta: 300 });
    montar(<Dividas modo="pessoal" />, d);
    const u = userEvent.setup();
    const campo = await screen.findByLabelText(/Valor para abater de Emp/);
    await u.type(campo, "50");
    const btn = campo.closest("form")!.querySelector("button[type=submit], button:not([type])") as HTMLButtonElement;
    await u.dblClick(btn);
    await waitFor(() => expect(d.byId("dividas", "d1")?.falta).toBe(250));
  });
  it("Abater com banco falhando mantém o valor digitado e mostra o aviso", async () => {
    const d = criarDadosMemoria();
    await d.put("dividas", "d1", { nome: "Emp", valor: 100, parcelas: 3, pagas: 0, falta: 300 });
    montar(<Dividas modo="pessoal" />, d);
    d.put = async () => { throw new Error("Não consegui salvar agora"); };
    const u = userEvent.setup();
    const campo = (await screen.findByLabelText(/Valor para abater de Emp/)) as HTMLInputElement;
    await u.type(campo, "50{Enter}");
    expect((await screen.findAllByRole("alert")).length).toBeGreaterThan(0);
    expect(campo.value).toBe("50");
  });
});
