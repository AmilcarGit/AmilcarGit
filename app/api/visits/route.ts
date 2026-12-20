import { NextResponse } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// Contador propio en Supabase. La tabla solo se toca mediante dos funciones (RPC) con permisos mínimos:
// site_visits_get (leer) y site_visits_hit (sumar 1). Variables de entorno (solo servidor, nunca en el cliente):
//   SUPABASE_URL  y  SUPABASE_PUBLISHABLE_KEY (la clave pública "publishable"/anon).
const NO_STORE = { "Cache-Control": "no-store, max-age=0" };

export async function GET(request: Request) {
  const track = new URL(request.url).searchParams.get("track") !== "0";
  const base = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_PUBLISHABLE_KEY;

  try {
    if (!base || !key) throw new Error("Falta configurar Supabase");
    const response = await fetch(`${base.replace(/\/$/, "")}/rest/v1/rpc/${track ? "site_visits_hit" : "site_visits_get"}`, {
      method: "POST",
      headers: { apikey: key, Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: "{}",
      cache: "no-store",
      signal: AbortSignal.timeout(5000),
    });
    if (!response.ok) throw new Error("Supabase devolvió un error");

    const value = Number(await response.json());
    if (!Number.isFinite(value)) throw new Error("Valor inválido");
    return NextResponse.json({ visits: value }, { headers: NO_STORE });
  } catch {
    return NextResponse.json(
      { error: "El contador de visitas no está disponible temporalmente." },
      { status: 503, headers: NO_STORE },
    );
  }
}
