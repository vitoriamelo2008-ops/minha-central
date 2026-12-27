
import { redirect } from "next/navigation";
import { configSupabase } from "@/lib/supabase/config";
import { Adesivo } from "@/components/Adesivo";
import { FormEntrar } from "./FormEntrar";

export const metadata = { title: "Entrar · Meu cantinho" };

export default async function Entrar() {
  if (!configSupabase()) redirect("/inicio");

  return (
    <main className="login">
      <div className="awning login-toldo" aria-hidden="true" />

      <section className="card login-card">
        <Adesivo
          nome="borboleta-rosa"
          tam={72}
          giro={-10}
          className="login-st"
        />

        <h1>meu <i>cantinho</i></h1>

        <p className="sub">
          Só a Vic entra aqui. Digite sua senha para acessar sua central.
        </p>

        <FormEntrar />
      </section>
    </main>
  );
}
