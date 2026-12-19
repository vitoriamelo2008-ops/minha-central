// @vitest-environment jsdom
import { describe, it, expect, afterEach, vi } from "vitest";
import { render, screen, cleanup, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { criarDadosMemoria } from "@/lib/dados-memoria";
import { DadosProvider } from "@/components/DadosProvider";
import { DiaADia } from "@/telas/financas/DiaADia";
import { Geral } from "@/telas/financas/Geral";
import { Marcas } from "@/telas/financas/Marcas";
import { hojeISO } from "@/lib/lancamentos";
import type { Dados } from "@/lib/dados";
import type { ReactElement } from "react";

afterEach(() => { cleanup(); vi.useRealTimers(); });
const montar = (el: ReactElement, d: Dados = criarDadosMemoria()) => render(<DadosProvider dados={d}>{el}</DadosProvider>);
const hoje = hojeISO();
const l = (extra: Record<string, unknown>) => ({ tipo: "saida", valor: 10, data: hoje, cat: "mercado", desc: "", conta: "Pix", modo: "pessoal", criado: 1, ...extra });

describe("DiaADia", () => {
  it("lança com valor 1.234,56, respeita Enter e esvazia", async () => {
    const d = criarDadosMemoria();
    const u = userEvent.setup();
    montar(<DiaADia modo="pessoal" />, d);
    await u.type(screen.getByLabelText("Valor"), "1.234,56{Enter}");
    await waitFor(() => expect(d.get("lancamentos")).toHaveLength(1));
    expect(d.get("lancamentos")[0]).toMatchObject({ valor: 1234.56, tipo: "saida", modo: "pessoal" });
    expect((screen.getByLabelText("Valor") as HTMLInputElement).value).toBe("");
  });
  it("valor inválido mostra aviso e não grava", async () => {
    const d = criarDadosMemoria();
    const u = userEvent.setup();
    montar(<DiaADia modo="pessoal" />, d);
    await u.type(screen.getByLabelText("Valor"), "abc{Enter}");
    expect((await screen.findByRole("alert")).textContent).toMatch(/valor/i);
    expect(d.get("lancamentos")).toEqual([]);
  });
  it("lista só o modo recebido e apaga", async () => {
    const d = criarDadosMemoria();
    await d.put("lancamentos", null, l({ desc: "do pessoal" }));
    await d.put("lancamentos", null, l({ desc: "do negocio", modo: "negocios" }));
    const u = userEvent.setup();
    montar(<DiaADia modo="negocios" />, d);
    expect(await screen.findByText(/do negocio/)).toBeTruthy();
    expect(screen.queryByText(/do pessoal/)).toBeNull();
    await u.click(screen.getByLabelText(/Apagar mercado do negocio/));
    await waitFor(() => expect(d.get("lancamentos")).toHaveLength(1));
  });
  it("navega entre meses", async () => {
    const d = criarDadosMemoria();
    const ant = new Date(); ant.setDate(1); ant.setMonth(ant.getMonth() - 1);
    await d.put("lancamentos", null, l({ desc: "mes passado", data: hojeISO(ant) }));
    const u = userEvent.setup();
    montar(<DiaADia modo="pessoal" />, d);
    expect(await screen.findByText(/Nada lançado neste mês/)).toBeTruthy();
    await u.click(screen.getByLabelText("Mês anterior"));
    expect(await screen.findByText(/mes passado/)).toBeTruthy();
    await u.click(screen.getByLabelText("Próximo mês"));
    expect(screen.queryByText(/mes passado/)).toBeNull();
  });
  it("importa CSV com prévia, não duplica e nunca grava dados sensíveis", async () => {
    const d = criarDadosMemoria();
    const u = userEvent.setup();
    montar(<DiaADia modo="pessoal" />, d);
    const csv = "Data;CPF;Agência;Descrição;Valor\n05/12/2026;123.456.789-09;0001;Padaria;-12,50\nruim;;;;x";
    const arq = () => new File([csv], "extrato.csv", { type: "text/csv" });
    await u.upload(screen.getByLabelText(/Arquivo CSV/), arq());
    expect((await screen.findByRole("status", {})).textContent).toContain("1 linhas, 1 ignoradas");
    expect(d.get("lancamentos")).toEqual([]);
    await u.click(screen.getByRole("button", { name: /Importar 1/ }));
    await waitFor(() => expect(d.get("lancamentos")).toHaveLength(1));
    expect(JSON.stringify(d.get("lancamentos"))).not.toMatch(/123\.456|0001/);
    expect(d.get("lancamentos")[0]).toMatchObject({ cat: "outros", valor: 12.5, desc: "Padaria", data: "2026-12-05" });
    // mesmo arquivo de novo
    await u.upload(screen.getByLabelText(/Arquivo CSV/), arq());
    await waitFor(() => expect(screen.getByText(/já estavam aqui/)).toBeTruthy());
    expect((screen.getByRole("button", { name: /Importar 0/ }) as HTMLButtonElement).disabled).toBe(true);
    expect(d.get("lancamentos")).toHaveLength(1);
  });
  it("falha do banco mostra aviso", async () => {
    const d = criarDadosMemoria();
    d.put = async () => { throw new Error("x"); };
    const u = userEvent.setup();
    montar(<DiaADia modo="pessoal" />, d);
    await u.type(screen.getByLabelText("Valor"), "5{Enter}");
    expect((await screen.findByRole("alert")).textContent).toContain("Não consegui salvar agora");
  });
});

describe("Geral", () => {
  it("cartões somam o mês sem transferência", async () => {
    const d = criarDadosMemoria();
    await d.put("lancamentos", null, l({ tipo: "entrada", valor: 100, cat: "outros" }));
    await d.put("lancamentos", null, l({ valor: 30.1 }));
    await d.put("lancamentos", null, l({ valor: 999, cat: "transferencia" }));
    montar(<Geral modo="pessoal" />, d);
    expect(await screen.findByText("R$ 100,00")).toBeTruthy();
    expect(screen.getAllByText("R$ 30,10").length).toBeGreaterThan(0);
    expect(screen.getByText("R$ 69,90")).toBeTruthy();
    expect(screen.queryByLabelText(/transferência:/)).toBeNull();
    expect(screen.getByLabelText("mercado: R$ 30,10")).toBeTruthy();
  });
  it("vazio", async () => {
    montar(<Geral modo="negocios" />);
    expect(await screen.findByText(/Sem gastos lançados/)).toBeTruthy();
  });
});

describe("Marcas", () => {
  it("receita por marca só do modo negócios", async () => {
    const d = criarDadosMemoria();
    await d.put("lancamentos", null, l({ tipo: "entrada", valor: 200, modo: "negocios", marca: "mvic", cat: "cliente/patroa" }));
    await d.put("lancamentos", null, l({ tipo: "entrada", valor: 50, modo: "pessoal", marca: "mvic" }));
    montar(<Marcas modo="negocios" />, d);
    expect(await screen.findByLabelText("Mvic: R$ 200,00")).toBeTruthy();
  });
  it("atalho preenche e cadastra recebimento fixo sem valor", async () => {
    const d = criarDadosMemoria();
    const u = userEvent.setup();
    montar(<Marcas modo="negocios" />, d);
    await u.click(screen.getByRole("button", { name: "Mvic (sábados)" }));
    expect((screen.getByLabelText("Nome") as HTMLInputElement).value).toBe("Mvic (sábados)");
    await u.click(screen.getByRole("button", { name: "Cadastrar" }));
    await waitFor(() => expect(d.get("recorrentes")).toHaveLength(1));
    expect(d.get("recorrentes")[0]).toMatchObject({ nome: "Mvic (sábados)", freq: "semanal", diaSemana: 6, marca: "mvic", modo: "negocios" });
    expect(d.get("recorrentes")[0].valor).toBeUndefined();
  });
  it("lembrete 'hoje é dia de receber' e registrar recebimento", async () => {
    const d = criarDadosMemoria();
    const dia = new Date().getDay();
    await d.put("recorrentes", null, { nome: "Fixo teste", freq: "semanal", diaSemana: dia, marca: "mvic", modo: "negocios" });
    await d.put("recorrentes", null, { nome: "Outro dia", freq: "semanal", diaSemana: (dia + 1) % 7, modo: "negocios" });
    const u = userEvent.setup();
    montar(<Marcas modo="negocios" />, d);
    expect(await screen.findByText(/Hoje é dia de receber: Fixo teste/)).toBeTruthy();
    expect(screen.queryByText(/Hoje é dia de receber: Outro dia/)).toBeNull();
    await u.type(screen.getByLabelText("Valor recebido de Fixo teste"), "150,50");
    await u.click(screen.getByRole("button", { name: "Recebi" }));
    await waitFor(() => expect(d.get("lancamentos")).toHaveLength(1));
    expect(d.get("lancamentos")[0]).toMatchObject({ tipo: "entrada", valor: 150.5, cat: "cliente/patroa", marca: "mvic", modo: "negocios" });
  });
});

describe("importação interrompida no meio", () => {
  it("depois de uma falha, o botão passa a oferecer só o que faltou (sem duplicar)", async () => {
    const d = criarDadosMemoria();
    const u = userEvent.setup();
    montar(<DiaADia modo="pessoal" />, d);
    const csv = "Data;Descrição;Valor\n01/12/2026;A;-1,00\n02/12/2026;B;-2,00\n03/12/2026;C;-3,00";
    await u.upload(screen.getByLabelText(/Arquivo CSV/), new File([csv], "e.csv", { type: "text/csv" }));
    await screen.findByRole("button", { name: /Importar 3/ });
    const orig = d.put.bind(d);
    let n = 0;
    d.put = async (...a: Parameters<typeof orig>) => { if (++n === 2) throw new Error("x"); return orig(...a); };
    await u.click(screen.getByRole("button", { name: /Importar 3/ }));
    await screen.findByRole("button", { name: /Importar 2/ });
    d.put = orig;
    await u.click(screen.getByRole("button", { name: /Importar 2/ }));
    await waitFor(() => expect(d.get("lancamentos")).toHaveLength(3));
  });
});
