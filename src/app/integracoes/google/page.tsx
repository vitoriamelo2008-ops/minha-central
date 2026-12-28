import { redirect } from "next/navigation";
import { clienteSupabaseServidor } from "@/lib/google-calendar/server";
import { AcoesGoogle } from "./AcoesGoogle";

type Props = { searchParams: Promise<{ conectado?: string; erro?: string }> };

export default async function IntegracaoGoogle({ searchParams }: Props) {
  const sb = await clienteSupabaseServidor();
  const { data: { user } } = await sb.auth.getUser();
  if (!user) redirect("/entrar");
  const { data } = await sb.from("registros").select("data").eq("col", "integracoes").eq("id", "google_calendar").maybeSingle();
  const conectado = Boolean(data?.data?.refresh_token);
  const q = await searchParams;
  return <main className="pagina" style={{ maxWidth: 760, margin: "0 auto", padding: 24 }}>
    <section className="card">
      <div className="hd"><h1>Integrações <i>Google Agenda</i></h1></div>
      {q.conectado === "1" && <p className="note">Conta Google conectada com sucesso!</p>}
      {q.erro && <p className="note" role="alert">{q.erro}</p>}
      <p className="sub">Importe seus compromissos do Google Agenda para a agenda da Minha Central. A sincronização atualiza os eventos importados sem substituir seus compromissos criados manualmente.</p>
      <p><b>Status:</b> {conectado ? "Conectado" : "Não conectado"}</p>
      {conectado && typeof data?.data?.email === "string" && <p className="sub">Conta: {data.data.email}</p>}
      <AcoesGoogle />
      <p className="sub" style={{ marginTop: 16 }}>A importação consulta eventos dos últimos 30 dias e dos próximos 365 dias. A conexão permite apenas leitura dos eventos.</p>
    </section>
  </main>;
}
