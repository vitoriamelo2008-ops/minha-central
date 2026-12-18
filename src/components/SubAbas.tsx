import Link from "next/link";
import type { SubAba } from "@/config/abas";

type Props = { base: string; subs: SubAba[]; atual: string; extra?: string; rotulo: string; modo?: boolean };

/** Sub-abas como links (?aba=...), para funcionar sem JavaScript e com o teclado. */
export function SubAbas({ base, subs, atual, extra = "", rotulo, modo }: Props) {
  return (
    <nav className={`subs${modo ? " mode" : ""}`} aria-label={rotulo}>
      {subs.map((s) => (
        <Link key={s.id} href={`${base}?aba=${s.id}${extra}`} aria-current={s.id === atual ? "page" : undefined} className="subtab" prefetch={false}>
          {s.nome}
        </Link>
      ))}
    </nav>
  );
}
