import { NextResponse } from "next/server";
import { clienteSupabaseServidor, dataEmSaoPaulo, descriptografarToken, idEventoGoogle } from "@/lib/google-calendar/server";

export const runtime = "nodejs";

type EventoGoogle = { id: string; status?: string; summary?: string; start?: { date?: string; dateTime?: string }; end?: { date?: string; dateTime?: string }; htmlLink?: string };

async function atualizarAccessToken(refreshToken: string) {
  const { GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET } = process.env;
  if (!GOOGLE_CLIENT_ID || !GOOGLE_CLIENT_SECRET) throw new Error("Credenciais Google não configuradas na Vercel.");
  const r = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST", headers: { "content-type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ client_id: GOOGLE_CLIENT_ID, client_secret: GOOGLE_CLIENT_SECRET, refresh_token: refreshToken, grant_type: "refresh_token" }),
    cache: "no-store",
  });
  const j = await r.json();
  if (!r.ok || !j.access_token) throw new Error("A conexão com o Google expirou. Conecte novamente.");
  return j.access_token as string;
}

export async function POST() {
  try {
    const sb = await clienteSupabaseServidor();
    const { data: { user } } = await sb.auth.getUser();
    if (!user) return NextResponse.json({ erro: "Faça login novamente." }, { status: 401 });

    const { data: integracao, error: erroIntegracao } = await sb.from("registros").select("data").eq("col", "integracoes").eq("id", "google_calendar").maybeSingle();
    if (erroIntegracao || !integracao?.data?.refresh_token) return NextResponse.json({ erro: "Conecte sua conta Google primeiro." }, { status: 400 });

    const refreshToken = descriptografarToken(String(integracao.data.refresh_token));
    const accessToken = await atualizarAccessToken(refreshToken);
    const agora = new Date();
    const inicio = new Date(agora); inicio.setDate(inicio.getDate() - 30);
    const fim = new Date(agora); fim.setDate(fim.getDate() + 365);
    const params = new URLSearchParams({ calendarId: "primary", timeMin: inicio.toISOString(), timeMax: fim.toISOString(), singleEvents: "true", orderBy: "startTime", maxResults: "2500" });
    const r = await fetch("https://www.googleapis.com/calendar/v3/calendars/primary/events?" + params, { headers: { authorization: "Bearer " + accessToken }, cache: "no-store" });
    const payload = await r.json();
    if (!r.ok) throw new Error(payload.error?.message ?? "O Google não conseguiu fornecer os eventos.");
    const eventos = (payload.items ?? []) as EventoGoogle[];
    let importados = 0;
    for (const ev of eventos) {
      if (!ev.id) continue;
      const id = idEventoGoogle(ev.id);
      if (ev.status === "cancelled") {
        await sb.from("registros").delete().eq("col", "eventos").eq("id", id);
        continue;
      }
      const inicioEvento = ev.start?.dateTime ? dataEmSaoPaulo(ev.start.dateTime) : ev.start?.date ? { dia: ev.start.date, hora: "" } : null;
      if (!inicioEvento?.dia) continue;
      const texto = (ev.summary || "Evento do Google Agenda").trim().slice(0, 140);
      const { error } = await sb.from("registros").upsert({
        col: "eventos", id,
        data: { texto, dia: inicioEvento.dia, hora: inicioEvento.hora ?? "", origem: "google_calendar", google_event_id: ev.id, link_google: ev.htmlLink ?? "" },
      }, { onConflict: "user_id,col,id" });
      if (error) throw new Error("Falha ao importar um evento para a Minha Central.");
      importados++;
    }
    await sb.from("registros").upsert({
      col: "integracoes", id: "google_calendar",
      data: { ...integracao.data, sincronizado_em: new Date().toISOString() },
    }, { onConflict: "user_id,col,id" });
    return NextResponse.json({ ok: true, importados });
  } catch (e) {
    return NextResponse.json({ erro: e instanceof Error ? e.message : "Falha ao sincronizar." }, { status: 500 });
  }
}
