import type { Dados, Registro } from "@/lib/dados";

/** Mesma interface do `criarDados`, mas só na memória (prévia sem Supabase e testes). */
export function criarDadosMemoria(): Dados {
  const cols = new Map<string, Map<string, Record<string, unknown>>>();
  const ouvintes = new Map<string, Set<(l: Registro[], erro?: boolean) => void>>();
  const col = (c: string) => {
    let m = cols.get(c);
    if (!m) cols.set(c, (m = new Map()));
    return m;
  };
  const get = (c: string): Registro[] => [...col(c)].map(([id, data]) => ({ id, ...data }));
  const avisar = (c: string) => ouvintes.get(c)?.forEach((fn) => fn(get(c)));
  return {
    get,
    byId: (c, id) => get(c).find((r) => r.id === id),
    async put(c, id, data, merge = false) {
      const chave = id ?? crypto.randomUUID();
      col(c).set(chave, merge ? { ...(col(c).get(chave) ?? {}), ...data } : data);
      avisar(c);
      return chave;
    },
    async del(c, id) {
      col(c).delete(id);
      avisar(c);
    },
    async carregar(c) {
      avisar(c);
    },
    listen(c, fn) {
      let s = ouvintes.get(c);
      if (!s) ouvintes.set(c, (s = new Set()));
      s.add(fn);
      queueMicrotask(() => fn(get(c)));
      return () => void s.delete(fn);
    },
  };
}
