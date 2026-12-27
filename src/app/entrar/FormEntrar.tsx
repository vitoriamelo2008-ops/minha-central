
"use client";

import { useState } from "react";
import { criarClienteNavegador } from "@/lib/supabase/client";

// Conta única autorizada para esta central pessoal.
const EMAIL_DA_CONTA = "vitoriamelo_2008@icloud.com";

export function FormEntrar() {
  const [estado, setEstado] = useState<"livre" | "entrando" | "erro">("livre");

  async function enviar(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();

    const senha = String(
      new FormData(e.currentTarget).get("senha") ?? ""
    );

    if (!senha) return;

    setEstado("entrando");

    try {
      const { error } =
        await criarClienteNavegador().auth.signInWithPassword({
          email: EMAIL_DA_CONTA,
          password: senha,
        });

      if (error) {
        setEstado("erro");
        return;
      }

      window.location.assign("/inicio");
    } catch {
      setEstado("erro");
    }
  }

  return (
    <form onSubmit={enviar} className="grid" style={{ gap: 12 }}>
      <div>
        <label className="f" htmlFor="senha">
          Sua senha
        </label>

        <input
          id="senha"
          name="senha"
          type="password"
          autoComplete="current-password"
          required
          autoFocus
          placeholder="Digite sua senha"
        />
      </div>

      {estado === "erro" && (
        <p className="note" role="alert">
          Não consegui entrar. Confira sua senha e tente novamente.
        </p>
      )}

      <button
        className="btn"
        type="submit"
        disabled={estado === "entrando"}
      >
        {estado === "entrando" ? "Entrando…" : "Entrar"}
      </button>
    </form>
  );
}
