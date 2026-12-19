import type { ReactNode } from "react";
import type { Aba } from "@/config/abas";
import { Adesivo } from "./Adesivo";
import { configSupabase } from "@/lib/supabase/config";
import { Menu } from "./Menu";
import { DadosProvider } from "./DadosProvider";

function dataDeHoje() {
  return new Intl.DateTimeFormat("pt-BR", { weekday: "short", day: "numeric", month: "short", timeZone: "America/Sao_Paulo" }).format(new Date());
}

export function Casca({ aba, children }: { aba: Aba; children: ReactNode }) {
  return (
    <div className="app">
      <a className="skip" href="#conteudo">Ir para o conteúdo</a>
      <Menu atual={aba.id} comSair={!!configSupabase()} />
      <div className="main">
        <div className="top">
          <header className="awning" aria-hidden="true" />
          <div className="titlebar">
            <div className="label">
              <div className="eb">{dataDeHoje()} · Meu cantinho</div>
              <h1>{aba.titulo[0]} <i>{aba.titulo[1]}</i></h1>
              <div className="fringe" aria-hidden="true" />
              <Adesivo nome="lua" className="lab-st lm" />
              <Adesivo nome="borboleta-rosa" className="lab-st bf" />
            </div>
          </div>
          <div id="stks">
            {aba.adesivos.map((s, i) => (
              <Adesivo key={i} nome={s.nome} tam={s.tam} giro={s.giro} className="stk" style={{ left: s.x, top: s.y }} />
            ))}
          </div>
        </div>
        <main className="wrap" id="conteudo"><DadosProvider>{children}</DadosProvider></main>
      </div>
    </div>
  );
}
