import Link from "next/link";
import { redirect } from "next/navigation";
import { ABAS, acharAba, acharSub } from "@/config/abas";
import { CHEFE, SETORES, type Agente } from "@/config/agentes";
import { Adesivo } from "@/components/Adesivo";
import { Casca } from "@/components/Casca";
import { ResumoInicio } from "@/components/ResumoInicio";
import { Tarefas } from "@/components/Tarefas";
import { VerDepois } from "@/components/VerDepois";
import { TELAS } from "@/telas";
import type { Modo } from "@/telas/tipos";
import { SubAbas } from "@/components/SubAbas";

type Busca = Record<string, string | string[] | undefined>;
const um = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

export default async function PaginaAba({ params, searchParams }: { params: Promise<{ aba: string }>; searchParams: Promise<Busca> }) {
  const { aba: id } = await params;
  if (!ABAS.some((a) => a.id === id)) redirect("/inicio");
  const q = await searchParams;
  const aba = acharAba(id);
  const sub = acharSub(aba, um(q.aba));
  const modo = um(q.modo) === "negocios" ? "negocios" : "pessoal";
  const extra = id === "financas" ? `&modo=${modo}` : "";

  return (
    <Casca aba={aba}>
      {id === "financas" && (
        <nav className="subs mode" aria-label="Pessoal ou Negócios">
          {(["pessoal", "negocios"] as const).map((m) => (
            <Link key={m} href={`/financas?aba=${sub}&modo=${m}`} className="subtab" aria-current={m === modo ? "page" : undefined} prefetch={false}>
              {m === "pessoal" ? "Pessoal" : "Negócios"}
            </Link>
          ))}
        </nav>
      )}
      {aba.subs && sub && <SubAbas base={`/${id}`} subs={aba.subs} atual={sub} extra={extra} rotulo={`Abas de ${aba.nome}`} />}
      {id === "agentes" ? <Agentes sub={sub} setor={um(q.setor)} /> : <Conteudo id={id} sub={sub} modo={modo} />}
    </Casca>
  );
}

function Conteudo({ id, sub, modo }: { id: string; sub?: string; modo: Modo }) {
  const aba = acharAba(id);
  const T = TELAS[id];
  const nomeSub = aba.subs?.find((s) => s.id === sub)?.nome;
  return (
    <div className="grid" style={{ gap: 16 }}>
      {id === "inicio" && sub === "resumo" && <ResumoInicio />}
      {id === "inicio" && sub === "tarefas" && <section className="card"><div className="hd"><h2>suas <i>tarefas</i></h2></div><Tarefas /></section>}
      {id === "inicio" && sub === "ver-depois" && <section className="card"><div className="hd"><h2>pra ver <i>depois</i></h2></div><VerDepois /></section>}
      {id === "inicio" ? null : T ? <T sub={sub ?? ""} modo={modo} /> : <section className="card">
        <div className="hd"><h2>{nomeSub ?? aba.nome} <i>em breve</i></h2><span className="tag ex">esqueleto</span></div>
        <p className="empty">{aba.vazio}</p>
      </section>}
    </div>
  );
}

function CartaoAgente({ a, chefe }: { a: Agente; chefe?: boolean }) {
  return (
    <div className="agent">
      <span className="av" aria-hidden="true">{a.emoji}</span>
      <div style={{ flex: 1 }}><b>{a.nome}</b><p className="sub">{a.descricao}</p></div>
      <span className={`tag${chefe ? "" : " ex"}`}>{chefe ? "chefe" : "stand-by"}</span>
    </div>
  );
}

function Agentes({ sub, setor }: { sub?: string; setor?: string }) {
  const sel = SETORES.find((s) => s.id === setor) ?? SETORES[0];
  const pos = [[50, 10], [94, 50], [50, 90], [6, 50]];
  if (sub === "lista")
    return (
      <div className="grid" style={{ gap: 16 }}>
        <section className="card"><div className="hd"><h2>a <i>chefe</i></h2></div><CartaoAgente a={CHEFE} chefe /></section>
        <div className="grid g2">
          {SETORES.map((s) => (
            <section className="card" key={s.id}>
              <div className="hd"><h2>setor <i>{s.nome.toLowerCase()}</i></h2></div>
              <div className="list">{s.agentes.map((a) => <CartaoAgente key={a.nome} a={a} />)}</div>
            </section>
          ))}
        </div>
      </div>
    );
  if (sub === "pedir")
    return (
      <section className="card">
        <div className="hd"><h2>pedir <i>algo</i></h2></div>
        <div className="note" style={{ marginBottom: 12 }}><b>Em stand-by: </b>as agentes ainda não rodam. Esta tela é só o encaixe do futuro &ldquo;dar tarefa&rdquo;.</div>
        <div className="grid" style={{ gap: 12 }}>
          <div><label className="f" htmlFor="ag">Pra quem</label>
            <select id="ag" disabled><option>A chefe</option></select></div>
          <div><label className="f" htmlFor="pedido">O que você quer</label>
            <textarea id="pedido" disabled placeholder="Quando as agentes forem liberadas, é aqui que você pede." /></div>
          <div><button className="btn" type="button" disabled>Pedir</button></div>
        </div>
      </section>
    );
  return (
    <div className="agentes-split">
      <section className="card">
        <div className="hd"><h2>a empresa <i>da Vic</i></h2></div>
        <div className="orbit">
          <div className="ring r2" /><div className="ring" /><div className="ring r3" />
          <div className="core"><Adesivo nome="sol" tam={120} />a chefe · você + claude</div>
          {SETORES.map((s, i) => (
            <Link key={s.id} href={`/agentes?aba=mapa&setor=${s.id}`} prefetch={false} className={`node t-${s.cor}`} aria-current={s.id === sel.id ? "true" : undefined} style={{ left: `${pos[i][0]}%`, top: `${pos[i][1]}%` }}>
              <Adesivo nome={s.adesivo} tam={38} />{s.nome}
            </Link>
          ))}
        </div>
        <p className="sub" style={{ textAlign: "center", marginTop: 8 }}>Toque num setor. A chefe fica no centro e chama cada um.</p>
      </section>
      <section className="card">
        <div className="hd"><h2>setor <i>{sel.nome.toLowerCase()}</i></h2></div>
        <div className="list">{sel.agentes.map((a) => <CartaoAgente key={a.nome} a={a} />)}</div>
        <div className="note" style={{ marginTop: 14 }}><b>Stand-by: </b>por enquanto elas só existem no desenho. A gente liga uma por uma, quando você quiser.</div>
      </section>
    </div>
  );
}
