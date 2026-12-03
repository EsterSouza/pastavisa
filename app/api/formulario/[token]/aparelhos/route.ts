import { NextRequest, NextResponse } from "next/server";
import { formularioPorToken, limitar, logFormulario, naoEncontrado, SEM_CACHE } from "@/lib/formulario/acesso";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Params = { params: { token: string } };
type Aparelho = { nome: string; registro: string; empresa: string | null; situacao: string; tom: string };

/**
 * Busca de aparelho pelo nome ou pelo registro (PV-037). A base é a consulta Anvisa do
 * InspecVISA (dados abertos, recarregada por semana), chamada pelo servidor com a chave de
 * serviço do PastaVISA. Sem a base configurada, responde lista vazia e a cliente digita à mão.
 */
export async function GET(req: NextRequest, { params }: Params) {
  const limite = limitar(req, "aparelhos");
  if (limite) return limite;
  try {
    const formulario = await formularioPorToken(params.token);
    if (!formulario) return naoEncontrado();

    const termo = (req.nextUrl.searchParams.get("q") || "").trim().slice(0, 80);
    if (termo.length < 3) return NextResponse.json({ aparelhos: [] }, { headers: SEM_CACHE });

    const url = process.env.INSPECVISA_SUPABASE_URL;
    const anon = process.env.INSPECVISA_SUPABASE_ANON_KEY;
    const chave = process.env.INSPECVISA_CHAVE_CONSULTA;
    if (!url || !anon || !chave) return NextResponse.json({ aparelhos: [], indisponivel: true }, { headers: SEM_CACHE });

    const res = await fetch(`${url.replace(/\/$/, "")}/rest/v1/rpc/anvisa_buscar_aparelho`, {
      method: "POST",
      headers: { apikey: anon, Authorization: `Bearer ${anon}`, "Content-Type": "application/json" },
      body: JSON.stringify({ p_termo: termo, p_chave: chave }),
      signal: AbortSignal.timeout(6000),
      cache: "no-store",
    });
    if (!res.ok) {
      logFormulario("aparelhos", res.status, new Error("consulta Anvisa indisponível"));
      return NextResponse.json({ aparelhos: [], indisponivel: true }, { headers: SEM_CACHE });
    }
    const dados = (await res.json()) as { aparelhos?: Aparelho[]; aproximado?: boolean; base?: string };
    return NextResponse.json({ aparelhos: dados.aparelhos ?? [], aproximado: dados.aproximado === true, base: dados.base ?? null }, { headers: SEM_CACHE });
  } catch (erro) {
    logFormulario("aparelhos", 500, erro);
    return NextResponse.json({ aparelhos: [], indisponivel: true }, { headers: SEM_CACHE });
  }
}
