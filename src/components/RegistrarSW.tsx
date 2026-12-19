"use client";
import { useEffect } from "react";

/** Registra o service worker só em produção (em desenvolvimento atrapalha o recarregamento). */
export function RegistrarSW() {
  useEffect(() => {
    if (process.env.NODE_ENV !== "production") return;
    if (!("serviceWorker" in navigator)) return;
    navigator.serviceWorker.register("/sw.js").catch(() => {});
  }, []);
  return null;
}
