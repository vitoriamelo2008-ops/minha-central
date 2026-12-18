import { NextResponse, type NextRequest } from "next/server";
import { configSupabase } from "@/lib/supabase/config";
import { criarClienteServidor } from "@/lib/supabase/server";

export async function POST(request: NextRequest) {
  if (configSupabase()) {
    try { await (await criarClienteServidor()).auth.signOut(); } catch { /* sai mesmo assim */ }
  }
  return NextResponse.redirect(new URL("/entrar", request.nextUrl.origin), 303);
}
