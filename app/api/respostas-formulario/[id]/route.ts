import { NextResponse } from "next/server";
import { RespostaRecebidaErro, respostaRecebidaCompleta } from "@/lib/formulario-recebido";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** PDF com as respostas e a lista dos arquivos, que vêm um a um (PV-038). */
export async function GET(_req: Request, { params }: { params: { id: string } }) {
  try {
    const { nome, nomePdf, pdf, arquivos } = await respostaRecebidaCompleta(params.id);
    return NextResponse.json(
      { nome, nomePdf, pdf: Buffer.from(pdf).toString("base64"), arquivos },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (error) {
    if (error instanceof RespostaRecebidaErro) return NextResponse.json({ error: error.message }, { status: 404 });
    console.error("[respostas-formulario] resposta", error);
    return NextResponse.json({ error: "Não deu para ler a resposta do Formulários." }, { status: 500 });
  }
}
