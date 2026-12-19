// @vitest-environment jsdom
import { describe, it, expect, afterEach, vi } from "vitest";
import { render, screen, cleanup } from "@testing-library/react";
import { criarDadosMemoria } from "@/lib/dados-memoria";
import { DadosProvider } from "@/components/DadosProvider";
import { ResumoInicio } from "@/components/ResumoInicio";
import { FRASES } from "@/lib/inicio";

vi.mock("next/link", () => ({ default: ({ href, children, ...r }: { href: string; children: React.ReactNode }) => <a href={href} {...r}>{children}</a> }));
afterEach(cleanup);

describe("ResumoInicio", () => {
  it("mostra 2 tarefas abertas (de 3) e a frase do dia", async () => {
    const d = criarDadosMemoria();
    await d.put("tarefas", null, { texto: "a", feito: false, criado: 1 });
    await d.put("tarefas", null, { texto: "b", feito: true, criado: 2 });
    await d.put("tarefas", null, { texto: "c", feito: false, criado: 3 });
    render(<DadosProvider dados={d}><ResumoInicio /></DadosProvider>);
    await screen.findAllByRole("img", { name: "2" });
    expect(screen.getAllByRole("img", { name: "2" })).toHaveLength(2); // tarefas abertas + precisa de você
    expect(FRASES.some((f) => screen.queryByText(`“${f}”`))).toBe(true);
  });
  it("sem tarefas mostra 0 e lista vazia", async () => {
    render(<DadosProvider dados={criarDadosMemoria()}><ResumoInicio /></DadosProvider>);
    expect((await screen.findAllByRole("img", { name: "0" })).length).toBeGreaterThanOrEqual(2);
    expect(await screen.findByText(/Nada por aqui/)).toBeTruthy();
  });
});
