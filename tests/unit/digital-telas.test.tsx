// @vitest-environment jsdom
import { describe, it, expect, afterEach } from "vitest";
import { render, screen, cleanup, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { criarDadosMemoria } from "@/lib/dados-memoria";
import { DadosProvider } from "@/components/DadosProvider";
import { Tela } from "@/telas/digital/Tela";
import { chaveDia } from "@/lib/digital";
import type { Dados } from "@/lib/dados";

afterEach(cleanup);
const montar = (sub: string, d: Dados = criarDadosMemoria()) => { render(<DadosProvider dados={d}><Tela sub={sub} modo="pessoal" /></DadosProvider>); return d; };

describe("Pauta", () => {
  it("guarda anotação da fonte em notas/radar-<fonte>", async () => {
    const u = userEvent.setup();
    const d = montar("pauta");
    await u.click(await screen.findByLabelText(/Minhas anotações de TikTok/));
    await u.paste("som novo");
    await u.click(screen.getByText("Salvar anotações"));
    await waitFor(() => expect(d.byId("notas", "radar-tiktok")?.texto).toBe("som novo"));
  });
  it("ideia vazia é rejeitada; ideia válida vira post em status ideia", async () => {
    const u = userEvent.setup();
    const d = montar("pauta");
    await u.click(screen.getByRole("tab", { name: "Minhas ideias" }));
    await u.type(await screen.findByLabelText("Ideia"), "   {Enter}");
    expect(d.get("ideias")).toEqual([]);
    await u.type(screen.getByLabelText("Ideia"), "Burnout{Enter}");
    await screen.findByText("Burnout");
    await u.click(screen.getByLabelText("Virar post: Burnout"));
    await waitFor(() => expect(d.get("posts")).toHaveLength(1));
    expect(d.get("posts")[0]).toMatchObject({ titulo: "Burnout", status: "ideia" });
  });
});

describe("Novo post", () => {
  it("avança e volta com limites; botão da Claude desativado", async () => {
    const u = userEvent.setup();
    const d = montar("novo-post");
    expect((screen.getByText("Gerar com a Claude") as HTMLButtonElement).disabled).toBe(true);
    expect(screen.getByText("em breve")).toBeTruthy();
    await u.type(screen.getByLabelText("Tema do post"), "Meu post{Enter}");
    await screen.findByText("Meu post");
    const voltar = screen.getByLabelText("Voltar Meu post") as HTMLButtonElement;
    expect(voltar.disabled).toBe(true);
    for (const st of ["roteiro", "gravado", "postado"]) {
      await u.click(screen.getByLabelText("Avançar Meu post"));
      await waitFor(() => expect(d.get("posts")[0].status).toBe(st));
    }
    expect((screen.getByLabelText("Avançar Meu post") as HTMLButtonElement).disabled).toBe(true);
    await u.click(screen.getByLabelText("Voltar Meu post"));
    await waitFor(() => expect(d.get("posts")[0].status).toBe("gravado"));
  });
  it("edita e salva o roteiro", async () => {
    const u = userEvent.setup();
    const d = montar("novo-post");
    await u.type(screen.getByLabelText("Tema do post"), "X{Enter}");
    await u.click(await screen.findByLabelText("Roteiro de X"));
    await u.paste("cena 1");
    await u.click(screen.getByText("Salvar roteiro"));
    await waitFor(() => expect(d.get("posts")[0].texto).toBe("cena 1"));
  });
});

describe("Números", () => {
  it("salva por marca e dia, valida entrada, tolera dias sem dado", async () => {
    const u = userEvent.setup();
    const d = montar("numeros");
    expect((await screen.findAllByText("Sem números nos últimos 14 dias.")).length).toBe(3);
    await u.type(screen.getByLabelText("Seguidores hoje (Prisma)"), "abc{Enter}");
    expect((await screen.findByRole("alert")).textContent).toMatch(/seguidores/);
    await u.clear(screen.getByLabelText("Seguidores hoje (Prisma)"));
    await u.type(screen.getByLabelText("Seguidores hoje (Prisma)"), "1.234{Enter}");
    await waitFor(() => expect(d.byId("numeros", `prisma_${chaveDia(new Date())}`)?.seguidores).toBe(1234));
  });
});

describe("Clientes (Mvic)", () => {
  it("cria e conclui tarefa com marca, sem aparecer pra outras", async () => {
    const u = userEvent.setup();
    const d = criarDadosMemoria();
    await d.put("tarefas", "o", { texto: "outra", feito: false, criado: 1 });
    montar("clientes", d);
    await u.type(await screen.findByLabelText("Nova tarefa Mvic"), "foto vitrine{Enter}");
    await screen.findByText("foto vitrine");
    expect(screen.queryByText("outra")).toBeNull();
    await u.click(screen.getByLabelText("Concluir foto vitrine"));
    await waitFor(() => expect(d.get("tarefas").find((t) => t.marca === "mvic")?.feito).toBe(true));
  });
});

describe("Shopee", () => {
  it("registra comissão do dia e mostra total do mês e em Comissões", async () => {
    const u = userEvent.setup();
    const d = montar("shopee");
    await u.type(await screen.findByLabelText("Comissão (R$) (Conta 1)"), "12,50{Enter}");
    await waitFor(() => expect(d.byId("shopee", `conta1_${chaveDia(new Date())}`)?.comissao).toBe(12.5));
    expect((await screen.findAllByText(/R\$\s*12,50/)).length).toBeGreaterThan(0);
    await u.click(screen.getByRole("tab", { name: "Comissões" }));
    expect((await screen.findAllByText(/R\$\s*12,50/)).length).toBeGreaterThan(0);
  });
  it("rejeita comissão negativa", async () => {
    const u = userEvent.setup();
    const d = montar("shopee");
    await u.type(await screen.findByLabelText("Comissão (R$) (Conta 1)"), "-5{Enter}");
    expect((await screen.findByRole("alert")).textContent).toMatch(/Comissão/);
    expect(d.get("shopee")).toEqual([]);
  });
});
