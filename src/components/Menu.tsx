"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { ABAS } from "@/config/abas";

const emCampo = (el: Element | null) =>
  !!el && (/^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName) || (el as HTMLElement).isContentEditable);

export function Menu({ atual }: { atual: string }) {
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
      <button className="theme" type="button" onClick={alternarTema} aria-label="Alternar claro e escuro">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 14.5A8 8 0 019.5 4 8 8 0 1020 14.5z" /></svg>
      </button>
    </aside>
  );
}
