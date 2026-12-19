import type { SupabaseClient } from "@supabase/supabase-js";

/** Só o pedaço do supabase-js que usamos (facilita testar com um cliente falso). */
export type ClienteDados = Pick<SupabaseClient, "from" | "channel" | "removeChannel">;
export type Registro = { id: string } & Record<string, unknown>;

type Mudanca = { eventType: string; new: { id?: string; data?: Record<string, unknown> }; old: { id?: string } };

/**
 * Camada de dados da Minha central. Mantém a interface do protótipo:
 * put(col, id, data, merge), del(col, id), get(col), byId(col, id), listen(col, fn).
 * Cada coleção (tarefas, lancamentos, livros...) vive na tabela `registros`, protegida por RLS.
 */
export function criarDados(sb: ClienteDados) {
  const cache = new Map<string, Map<string, Record<string, unknown>>>();
  const ouvintes = new Map<string, Set<(l: Registro[], erro?: boolean) => void>>();

  const colecao = (col: string) => {
    let c = cache.get(col);
    if (!c) cache.set(col, (c = new Map()));
    return c;
  };
  const get = (col: string): Registro[] => [...colecao(col)].map(([id, data]) => ({ id, ...data }));
  const byId = (col: string, id: string): Registro | undefined => get(col).find((r) => r.id === id);
  const avisar = (col: string) => ouvintes.get(col)?.forEach((fn) => fn(get(col)));

  async function carregar(col: string) {
    const { data, error } = await sb.from("registros").select("id,data").eq("col", col);
    if (error) throw new Error("Não consegui carregar agora");
    const c = colecao(col);
    c.clear();
    for (const l of (data ?? []) as { id: string; data: Record<string, unknown> }[]) c.set(l.id, l.data);
    avisar(col);
  }

  async function put(col: string, id: string | null, data: Record<string, unknown>, merge = false): Promise<string> {
    const chave = id ?? crypto.randomUUID();
    let final = data;
    if (merge) {
      const { data: atual } = await sb.from("registros").select("data").eq("col", col).eq("id", chave).maybeSingle();
      final = { ...((atual?.data as Record<string, unknown> | undefined) ?? {}), ...data };
    }
    const { error } = await sb.from("registros").upsert({ col, id: chave, data: final }, { onConflict: "user_id,col,id" });
    if (error) throw new Error("Não consegui salvar agora");
    colecao(col).set(chave, final);
    avisar(col);
    return chave;
  }

  async function del(col: string, id: string): Promise<void> {
    const { error } = await sb.from("registros").delete().eq("col", col).eq("id", id);
    if (error) throw new Error("Não consegui apagar agora");
    colecao(col).delete(id);
    avisar(col);
  }

  const canais = new Map<string, { canal: ReturnType<ClienteDados["channel"]> }>();

  /** Entrega a lista atual e depois cada mudança (inclusive de outro aparelho). Devolve a função que cancela. */
  function listen(col: string, fn: (l: Registro[], erro?: boolean) => void): () => void {
    let set = ouvintes.get(col);
    if (!set) ouvintes.set(col, (set = new Set()));
    set.add(fn);
    carregar(col).catch(() => fn(get(col), true));
    // Um canal só por coleção: duas telas ouvindo a mesma coleção não podem criar dois canais com o mesmo nome.
    if (!canais.has(col)) {
      const canal = sb
        .channel(`registros-${col}`)
        .on("postgres_changes", { event: "*", schema: "public", table: "registros", filter: `col=eq.${col}` }, (p: unknown) => {
          const m = p as Mudanca;
          if (m.eventType === "DELETE" && m.old.id) colecao(col).delete(m.old.id);
          else if (m.new.id) colecao(col).set(m.new.id, m.new.data ?? {});
          avisar(col);
        })
        .subscribe();
      canais.set(col, { canal });
    }
    return () => {
      set.delete(fn);
      if (set.size === 0) {
        const c = canais.get(col);
        if (c) sb.removeChannel(c.canal);
        canais.delete(col);
      }
    };
  }

  return { get, byId, put, del, carregar, listen };
}
export type Dados = ReturnType<typeof criarDados>;
