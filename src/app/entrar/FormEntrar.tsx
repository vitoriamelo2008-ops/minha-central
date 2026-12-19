"use client";
import { useState } from "react";
import { normalizarEmail } from "@/lib/acesso";
import { criarClienteNavegador } from "@/lib/supabase/client";

export function FormEntrar() {
  const [estado, setEstado] = useState<"livre" | "enviando" | "enviado" | "erro">("livre");

  async function enviar(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const email = normalizarEmail(String(new FormData(e.currentTarget).get("email") ?? ""));
    if (!email) return;
    setEstado("enviando");
    try {
      const { error } = await criarClienteNavegador().auth.signInWithOtp({ email, options: { shouldCreateUser: true, emailRedirectTo: `${location.origin}/auth/callback` } });
      setEstado(error ? "erro" : "enviado");
    } catch {
      setEstado("erro");
    }
  }

  if (estado === "enviado")
    return <p className="note" role="status"><b>Pronto!</b> Se esse e-mail for o liberado, o link chega em instantes. Abra o e-mail neste aparelho e toque no link. Olhe também o spam.</p>;

  return (
    <form onSubmit={enviar} className="grid" style={{ gap: 12 }}>
      <div>
        <label className="f" htmlFor="email">Seu e-mail</label>
        <input id="email" name="email" type="email" inputMode="email" autoComplete="email" required placeholder="voce@exemplo.com" />
      </div>
      {estado === "erro" && <p className="note" role="alert">Não consegui mandar o link agora. Confira o e-mail e tente de novo.</p>}
      <button className="btn" type="submit" disabled={estado === "enviando"}>{estado === "enviando" ? "Enviando…" : "Mandar link para o meu e-mail"}</button>
    </form>
  );
}
