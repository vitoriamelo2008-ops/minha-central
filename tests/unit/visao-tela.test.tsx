// @vitest-environment jsdom
import { describe, it, expect, afterEach, vi } from "vitest";
import { render, screen, cleanup, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { criarDadosMemoria } from "@/lib/dados-memoria";
import { criarFotosMemoria, type Fotos } from "@/lib/fotos";
import { DadosProvider } from "@/components/DadosProvider";
import { FotosProvider } from "@/telas/vision-board/FotosProvider";
import { Painel } from "@/telas/vision-board/Painel";
import type { Dados } from "@/lib/dados";

afterEach(cleanup);
URL.createObjectURL = vi.fn(() => "blob:x"); URL.revokeObjectURL = vi.fn();
const montar = (d: Dados = criarDadosMemoria(), f: Fotos = criarFotosMemoria()) =>
  render(<DadosProvider dados={d}><FotosProvider fotos={f} reduzir={async (b) => b}><Painel /></FotosProvider></DadosProvider>);
const arq = (nome = "a.png", tipo = "image/png") => new File([new Uint8Array(20)], nome, { type: tipo });
const entrada = () => screen.getByLabelText("Escolher fotos", { selector: "input" }) as HTMLInputElement;

describe("Vision board", () => {
  it("vazio, contagem e subir foto cria registro com a área", async () => {
    const d = criarDadosMemoria();
    const u = userEvent.setup({ applyAccept: false });
    montar(d);
    expect(await screen.findByText(/mural está vazio/)).toBeTruthy();
    expect(screen.getByText("dias pra 1º de janeiro de 2027")).toBeTruthy();
    await u.selectOptions(screen.getByLabelText("Área da foto"), "Viagens");
    await u.upload(entrada(), arq());
    await waitFor(() => expect(d.get("visao")).toHaveLength(1));
    expect(d.get("visao")[0].area).toBe("Viagens");
    expect(String(d.get("visao")[0].asset)).toMatch(/^memoria\//);
  });
  it("recusa tipo inválido e foto grande, sem criar registro", async () => {
    const d = criarDadosMemoria();
    const u = userEvent.setup({ applyAccept: false });
    montar(d);
    await u.upload(entrada(), arq("a.pdf", "application/pdf"));
    expect((await screen.findByRole("alert")).textContent).toMatch(/JPG, PNG/);
    const grande = new File([new Uint8Array(8 * 1024 * 1024 + 1)], "g.png", { type: "image/png" });
    await u.upload(entrada(), grande);
    await waitFor(() => expect(screen.getByRole("alert").textContent).toMatch(/5 MB/));
    expect(d.get("visao")).toHaveLength(0);
  });
  it("falha do upload mostra aviso e não cria registro", async () => {
    const d = criarDadosMemoria();
    const f = criarFotosMemoria();
    f.enviar = async () => { throw new Error("Não consegui enviar a foto agora"); };
    const u = userEvent.setup({ applyAccept: false });
    montar(d, f);
    await u.upload(entrada(), arq());
    expect((await screen.findByRole("alert")).textContent).toContain("Não consegui enviar a foto agora");
    expect(d.get("visao")).toHaveLength(0);
  });
  it("apagar remove o arquivo e o registro", async () => {
    const d = criarDadosMemoria();
    const f = criarFotosMemoria();
    const apagar = vi.spyOn(f, "apagar");
    const caminho = await f.enviar(new Blob(["x"], { type: "image/png" }), "a.png");
    await d.put("visao", "v1", { asset: caminho, area: "Casa", nota: "", criado: 1 });
    const u = userEvent.setup();
    montar(d, f);
    await u.click(await screen.findByLabelText("Remover foto de Casa"));
    await waitFor(() => expect(d.get("visao")).toHaveLength(0));
    expect(apagar).toHaveBeenCalledWith(caminho);
  });
  it("filtra por área", async () => {
    const d = criarDadosMemoria();
    await d.put("visao", "a", { asset: "memoria/a.png", area: "Casa", nota: "", criado: 1 });
    await d.put("visao", "b", { asset: "memoria/b.png", area: "Saúde", nota: "", criado: 2 });
    const u = userEvent.setup();
    montar(d);
    await screen.findByLabelText("Remover foto de Casa");
    await u.click(screen.getByRole("button", { name: "Saúde" }));
    expect(screen.queryByLabelText("Remover foto de Casa")).toBeNull();
    expect(screen.getByLabelText("Remover foto de Saúde")).toBeTruthy();
  });
  it("afirmações e filmes: criar e apagar", async () => {
    const d = criarDadosMemoria();
    const u = userEvent.setup();
    montar(d);
    await u.type(await screen.findByLabelText("Nova afirmação"), "Eu consigo{Enter}");
    await screen.findByText("“Eu consigo”");
    await u.type(screen.getByLabelText("Nova cena"), "Morar perto do mar{Enter}");
    await screen.findByText("Morar perto do mar");
    await u.click(screen.getByLabelText("Apagar Eu consigo"));
    await waitFor(() => expect(d.get("afirmacoes")).toHaveLength(0));
  });
});
