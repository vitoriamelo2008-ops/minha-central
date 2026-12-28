"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { ABAS } from "@/config/abas";

const emCampo = (el: Element | null) =>
  !!el && (/^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName) || (el as HTMLElement).isContentEditable);

export function Menu({ atual, comSair = false }: { atual: string; comSair?: boolean }) {
  const router = useRouter();

  useEffect(() => {
    const t = setTimeout(() => document.documentElement.classList.add("pronto"), 400);
    return () => clearTimeout(t);
  }, []);

  useEffect(() => {
    function tecla(e: KeyboardEvent) {
      if (!e.altKey || e.ctrlKey || e.metaKey || emCampo(document.activeElement)) return;
      const m = /^Digit([1-9])$/.exec(e.code);
      const alvo = m ? ABAS[Number(m[1]) - 1] : undefined;
      if (!alvo) return;
      e.preventDefault();
      router.push(`/${alvo.id}`);
    }
    document.addEventListener("keydown", tecla);
    return () => document.removeEventListener("keydown", tecla);
  }, [router]);

  function alternarTema() {
    const r = document.documentElement;
    const escuro = r.dataset.theme ? r.dataset.theme === "dark" : matchMedia("(prefers-color-scheme:dark)").matches;
    r.dataset.theme = escuro ? "light" : "dark";
    try { localStorage.setItem("central-tema", r.dataset.theme); } catch {}
  }

  return (
    <aside className="rail" aria-label="Menu principal">
      <div className="me" aria-hidden="true">V</div>
      <nav>
        {ABAS.map((a, i) => (
          <Link key={a.id} href={`/${a.id}`} className="nv" aria-current={a.id === atual ? "page" : undefined} title={`${a.nome} (Alt+${i + 1})`} prefetch={false}>
            <svg viewBox="0 0 24 24" aria-hidden="true" dangerouslySetInnerHTML={{ __html: a.icone }} />
            {a.nome}
          </Link>
        ))}
      </nav>
      <Link href="/integracoes/google" className="nv" title="Integrações">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 3v3m10-3v3M4 9h16M5 5h14a1 1 0 011 1v13H4V6a1 1 0 011-1zM8 13h3m2 0h3m-8 4h3" /></svg>
        Integrações
      </Link>
      {comSair && (
        <form action="/sair" method="post" className="sair">
          <button type="submit" className="theme" aria-label="Sair" title="Sair">
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 4H5a2 2 0 00-2 2v12a2 2 0 002 2h4M16 8l4 4-4 4M20 12H9" /></svg>
          </button>
        </form>
      )}
      <button className="theme" type="button" onClick={alternarTema} aria-label="Alternar claro e escuro">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 14.5A8 8 0 019.5 4 8 8 0 1020 14.5z" /></svg>
      </button>
    </aside>
  );
}
