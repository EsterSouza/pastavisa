import { NextResponse } from "next/server";
import { listarRespostasRecebidas } from "@/lib/formulario-recebido";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Respostas que o app Formulários mandou, da mais nova para a mais antiga (PV-038). */
export async function GET() {
  try {
    return NextResponse.json({ respostas: await listarRespostasRecebidas() }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("[respostas-formulario] lista", error);
    return NextResponse.json({ error: "Não deu para consultar as respostas do Formulários." }, { status: 500 });
  }
}
