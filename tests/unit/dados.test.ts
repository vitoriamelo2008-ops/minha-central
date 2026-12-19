import { describe, it, expect, vi } from "vitest";
import { criarDados, type ClienteDados } from "@/lib/dados";

/** Cliente falso que imita o pedaço do supabase-js que a camada usa. */
function falso() {
  const linhas = new Map<string, Record<string, unknown>>(); // chave "col|id"
  const ouvintes: ((p: { eventType: string; new: { id: string; data: object }; old: { id: string } }) => void)[] = [];
  const removidos: unknown[] = [];
  const cliente = {
    from: () => ({
      select: () => ({
        eq: (_k: string, col: string) => ({
          then: (ok: (r: unknown) => void) => ok({ data: [...linhas].filter(([k]) => k.startsWith(col + "|")).map(([k, data]) => ({ id: k.split("|")[1], data })), error: null }),
          eq: (_k2: string, id: string) => ({ maybeSingle: async () => ({ data: linhas.has(`${col}|${id}`) ? { data: linhas.get(`${col}|${id}`) } : null, error: null }) }),
        }),
      }),
      upsert: async (l: { col: string; id: string; data: Record<string, unknown> }) => { linhas.set(`${l.col}|${l.id}`, l.data); return { error: null }; },
      delete: () => ({ eq: (_k: string, col: string) => ({ eq: async (_k2: string, id: string) => { linhas.delete(`${col}|${id}`); return { error: null }; } }) }),
    }),
    channel: () => ({ on: (_t: string, _f: unknown, cb: (typeof ouvintes)[number]) => { ouvintes.push(cb); return { subscribe: () => ({}) }; } }),
    removeChannel: (c: unknown) => { removidos.push(c); },
  };
  return { cliente: cliente as unknown as ClienteDados, linhas, ouvintes, removidos };
}

describe("dados", () => {
  it("put sem id cria um id e get devolve {id, ...campos}", async () => {
    const f = falso();
    const d = criarDados(f.cliente);
    const id = await d.put("tarefas", null, { texto: "estudar", feito: false });
    expect(id).toBeTruthy();
    expect(d.get("tarefas")).toEqual([{ id, texto: "estudar", feito: false }]);
    expect(d.byId("tarefas", id)?.texto).toBe("estudar");
  });

  it("put com merge preserva campos que já existiam", async () => {
    const f = falso();
    const d = criarDados(f.cliente);
    await d.put("livros", "l1", { titulo: "Dom Casmurro", lidas: 10 });
    await d.put("livros", "l1", { lidas: 25 }, true);
    expect(d.byId("livros", "l1")).toEqual({ id: "l1", titulo: "Dom Casmurro", lidas: 25 });
  });

  it("put sem merge substitui tudo", async () => {
    const f = falso();
    const d = criarDados(f.cliente);
    await d.put("livros", "l1", { titulo: "A", lidas: 1 });
    await d.put("livros", "l1", { titulo: "B" });
    expect(d.byId("livros", "l1")).toEqual({ id: "l1", titulo: "B" });
  });

  it("del remove da lista e do banco", async () => {
    const f = falso();
    const d = criarDados(f.cliente);
    await d.put("tarefas", "t1", { texto: "x" });
    await d.del("tarefas", "t1");
    expect(d.get("tarefas")).toEqual([]);
    expect(f.linhas.size).toBe(0);
  });

  it("listen entrega o que já existe, avisa mudanças de outro aparelho e cancela", async () => {
    const f = falso();
    f.linhas.set("tarefas|t1", { texto: "antiga" });
    const d = criarDados(f.cliente);
    const visto = vi.fn();
    const parar = d.listen("tarefas", visto);
    await vi.waitFor(() => expect(visto).toHaveBeenCalledWith([{ id: "t1", texto: "antiga" }]));
    f.ouvintes[0]({ eventType: "INSERT", new: { id: "t2", data: { texto: "nova" } }, old: { id: "" } });
    expect(visto).toHaveBeenLastCalledWith([{ id: "t1", texto: "antiga" }, { id: "t2", texto: "nova" }]);
    f.ouvintes[0]({ eventType: "DELETE", new: { id: "", data: {} }, old: { id: "t1" } });
    expect(visto).toHaveBeenLastCalledWith([{ id: "t2", texto: "nova" }]);
    parar();
    expect(f.removidos.length).toBe(1);
  });

  it("falha do banco vira erro com mensagem amigável e não muda a lista", async () => {
    const f = falso();
    const ruim = { ...f.cliente, from: () => ({ upsert: async () => ({ error: { message: "boom" } }) }) } as unknown as ClienteDados;
    const d = criarDados(ruim);
    await expect(d.put("tarefas", "t1", { texto: "x" })).rejects.toThrow("Não consegui salvar agora");
    expect(d.get("tarefas")).toEqual([]);
  });

  it("duas telas ouvindo a mesma coleção usam um só canal, fechado só quando a última sai", async () => {
    const f = falso();
    let canais = 0;
    const orig = (f.cliente as unknown as { channel: () => unknown }).channel;
    (f.cliente as unknown as { channel: () => unknown }).channel = () => { canais++; return (orig as () => unknown)(); };
    const d = criarDados(f.cliente);
    const a = d.listen("tarefas", () => {});
    const b = d.listen("tarefas", () => {});
    expect(canais).toBe(1);
    a();
    expect(f.removidos.length).toBe(0);
    b();
    expect(f.removidos.length).toBe(1);
  });
});

describe("dados: falha ao carregar", () => {
  it("avisa o ouvinte com erro=true em vez de fingir que a lista está vazia", async () => {
    const f = falso();
    (f.cliente as unknown as { from: () => unknown }).from = () => ({ select: () => ({ eq: () => ({ then: (ok: (r: unknown) => void) => ok({ data: null, error: { message: "x" } }) }) }) });
    const d = criarDados(f.cliente);
    const visto: boolean[] = [];
    d.listen("tarefas", (_l, erro) => visto.push(!!erro));
    await new Promise((r) => setTimeout(r, 0));
    expect(visto).toContain(true);
  });
});
