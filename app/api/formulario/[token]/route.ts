import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { formularioPorToken, limitar, logFormulario, naoEncontrado, SEM_CACHE } from "@/lib/formulario/acesso";
import { formularioTravado, TAMANHO_MAXIMO_RESPOSTA, visaoPublica } from "@/lib/formulario/visao";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Params = { params: { token: string } };

/** Abre o formulário pelo link. Rascunho salvo em um aparelho abre em outro. */
export async function GET(req: NextRequest, { params }: Params) {
  const limite = limitar(req, "abrir");
  if (limite) return limite;
  try {
    const formulario = await formularioPorToken(params.token);
    if (!formulario) return naoEncontrado();
    return NextResponse.json(visaoPublica(formulario), { headers: SEM_CACHE });
  } catch (erro) {
    logFormulario("abrir", 500, erro);
    return NextResponse.json({ error: "Não consegui abrir agora. Tente de novo." }, { status: 500 });
  }
}

/**
 * Salva o rascunho: substitui a resposta inteira. Corrigir depois de enviar é
 * permitido até a produção começar, como no protótipo ("se corrigir algo, envie
 * de novo"); por isso salvar volta o estado para rascunho.
 */
export async function PUT(req: NextRequest, { params }: Params) {
  const limite = limitar(req, "salvar");
  if (limite) return limite;
  try {
    const formulario = await formularioPorToken(params.token);
    if (!formulario) return naoEncontrado();
    if (formularioTravado(formulario)) {
      return NextResponse.json({ error: "A produção da sua pasta já começou." }, { status: 409 });
    }

    const texto = await req.text();
    if (Buffer.byteLength(texto) > TAMANHO_MAXIMO_RESPOSTA) {
      return NextResponse.json({ error: "Resposta grande demais." }, { status: 413 });
    }
    let corpo: unknown;
    try {
      corpo = JSON.parse(texto);
    } catch {
      corpo = null;
    }
    const resposta = (corpo as { resposta?: unknown } | null)?.resposta;
    if (!resposta || typeof resposta !== "object" || Array.isArray(resposta)) {
      return NextResponse.json({ error: "Resposta inválida." }, { status: 400 });
    }

    const atualizado = await prisma.formularioCliente.update({
      where: { id: formulario.id },
      data: { resposta: JSON.stringify(resposta), estado: "rascunho" },
    });
    return NextResponse.json(visaoPublica(atualizado), { headers: SEM_CACHE });
  } catch (erro) {
    logFormulario("salvar", 500, erro);
    return NextResponse.json({ error: "Não consegui salvar agora. Suas respostas continuam na tela." }, { status: 500 });
  }
}
