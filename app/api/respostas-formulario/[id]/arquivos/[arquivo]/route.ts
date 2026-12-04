import { NextResponse } from "next/server";
import sharp from "sharp";
import { arquivoDaRespostaRecebida, RespostaRecebidaErro } from "@/lib/formulario-recebido";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// A resposta de uma função na Vercel para em 4,5 MB; foto maior vira JPEG menor (como no forms.app).
const LIMITE = 4 * 1024 * 1024;

export async function GET(_req: Request, { params }: { params: { id: string; arquivo: string } }) {
  try {
    const baixado = await arquivoDaRespostaRecebida(params.id, params.arquivo);
    let { nome, tipo } = baixado;
    let corpo: Buffer = baixado.conteudo;
    if (corpo.length > LIMITE && tipo.startsWith("image/")) {
      corpo = await sharp(corpo).rotate().resize({ width: 2400, height: 2400, fit: "inside", withoutEnlargement: true }).jpeg({ quality: 82 }).toBuffer();
      nome = nome.replace(/\.[^.]+$/, "") + ".jpg";
      tipo = "image/jpeg";
    }
    if (corpo.length > LIMITE) {
      return NextResponse.json({ error: `${nome} passa de 4 MB. Baixe pelo painel do Formulários.` }, { status: 413 });
    }
    return new NextResponse(new Uint8Array(corpo), {
      headers: { "Content-Type": tipo, "X-Nome-Arquivo": encodeURIComponent(nome), "Cache-Control": "no-store" },
    });
  } catch (error) {
    if (error instanceof RespostaRecebidaErro) return NextResponse.json({ error: error.message }, { status: 404 });
    console.error("[respostas-formulario] arquivo", error);
    return NextResponse.json({ error: "Não deu para baixar o arquivo do Formulários." }, { status: 500 });
  }
}
