// @vitest-environment jsdom
import { describe, it, expect } from "vitest";
import { render, screen, act } from "@testing-library/react";
import { criarDadosMemoria } from "@/lib/dados-memoria";
import { DadosProvider, useColecao } from "@/components/DadosProvider";

function Lista() {
  const { lista, carregando } = useColecao("tarefas");
  return <p data-testid="s">{carregando ? "carregando" : lista.map((r) => String(r.texto)).join(",") || "vazio"}</p>;
}

describe("useColecao", () => {
  it("começa carregando, mostra a lista e atualiza após put", async () => {
    const d = criarDadosMemoria();
    render(<DadosProvider dados={d}><Lista /></DadosProvider>);
    expect(screen.getByTestId("s").textContent).toBe("carregando");
    await act(async () => { await Promise.resolve(); });
    expect(screen.getByTestId("s").textContent).toBe("vazio");
    await act(async () => { await d.put("tarefas", null, { texto: "oi" }); });
    expect(screen.getByTestId("s").textContent).toBe("oi");
  });
});
