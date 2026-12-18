import { redirect } from "next/navigation";
import { configSupabase } from "@/lib/supabase/config";
import { Adesivo } from "@/components/Adesivo";
import { FormEntrar } from "./FormEntrar";

export const metadata = { title: "Entrar · Meu cantinho" };

export default async function Entrar({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  if (!configSupabase()) redirect("/inicio"); // sem banco configurado não há o que proteger
  const q = await searchParams;
  const erro = q.erro === "link" ? "Esse link não funciona mais. Peça um novo abaixo." : null;
  return (
    <main className="login">
      <div className="awning login-toldo" aria-hidden="true" />
      <section className="card login-card">
        <Adesivo nome="borboleta-rosa" tam={72} giro={-10} className="login-st" />
        <h1>meu <i>cantinho</i></h1>
        <p className="sub">Só a Vic entra aqui. Digite o seu e-mail e eu mando um link para entrar, sem senha.</p>
        {erro && <p className="note" role="alert">{erro}</p>}
        <FormEntrar />
      </section>
    </main>
  );
}
