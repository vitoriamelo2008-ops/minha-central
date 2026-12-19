import { describe, it, expect, vi } from "vitest";
import { criarDadosMemoria } from "@/lib/dados-memoria";

describe("dados em memória", () => {
  it("put/get/merge/del", async () => {
    const d = criarDadosMemoria();
    const id = await d.put("tarefas", null, { texto: "a", feito: false });
    expect(d.get("tarefas")).toEqual([{ id, texto: "a", feito: false }]);
    await d.put("tarefas", id, { feito: true }, true);
    expect(d.byId("tarefas", id)).toEqual({ id, texto: "a", feito: true });
    await d.del("tarefas", id);
    expect(d.get("tarefas")).toEqual([]);
  });
  it("listen entrega a lista atual e cada mudança, e cancela", async () => {
    const d = criarDadosMemoria();
    const fn = vi.fn();
    const parar = d.listen("tarefas", fn);
    await Promise.resolve();
    expect(fn).toHaveBeenCalledWith([]);
    await d.put("tarefas", null, { texto: "x" });
    expect(fn).toHaveBeenLastCalledWith([expect.objectContaining({ texto: "x" })]);
    parar();
    const n = fn.mock.calls.length;
    await d.put("tarefas", null, { texto: "y" });
    expect(fn.mock.calls.length).toBe(n);
  });
});
