"use client";
import { useState } from "react";
import { useColecao, useDados } from "@/components/DadosProvider";
import { carregarSemente, sementeDisponivel } from "@/lib/patrimonio";
import "./patri.css";

/**
 * Botão "Carregar meus dados iniciais". Aparece só com cartões, dívidas e metas vazios.
 * Quem cuida da aba Geral deve renderizar <Semente /> no topo (não recebe props).
 */
export function Semente() {
  const dados = useDados();
  const cartoes = useColecao("cartoes");
  const dividas = useColecao("dividas");
  const metas = useColecao("metas");
  const [estado, setEstado] = useState<"ocioso" | "salvando" | "pronto">("ocioso");
  const [erro, setErro] = useState("");

  async function carregar() {
    if (estado === "salvando") return;
    setEstado("salvando");
    setErro("");
    try {
      await carregarSemente(dados);
      setEstado("pronto");
    } catch {
      setErro("Não consegui salvar agora");
      setEstado("ocioso");
    }
  }

  if (estado === "pronto") return <p className="note" role="status">Pronto! Seus dados iniciais foram carregados.</p>;
  const carregando = cartoes.carregando || dividas.carregando || metas.carregando;
  // se não deu para ler o banco, "vazio" pode ser mentira: não oferece a semente
  if (cartoes.erro || dividas.erro || metas.erro) return null;
  if (carregando || !sementeDisponivel({ cartoes: cartoes.lista.length, dividas: dividas.lista.length, metas: metas.lista.length })) return null;

  return (
    <section className="card pat-semente" aria-label="Dados iniciais">
      <p className="grow">Suas finanças estão vazias. Quer começar com o que já sabemos (cartões, dívidas, meta e guardado)?</p>
      <button type="button" className="btn" disabled={estado === "salvando"} onClick={carregar}>Carregar meus dados iniciais</button>
      {erro && <p role="alert" className="aviso">{erro}</p>}
    </section>
  );
}
