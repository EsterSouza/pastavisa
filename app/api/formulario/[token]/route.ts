import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { formularioPorToken, limitar, logFormulario, naoEncontrado, SEM_CACHE } from "@/lib/formulario/acesso";
import { formularioEnviado, formularioTravado, jaEnviado, lerResposta, TAMANHO_MAXIMO_RESPOSTA, visaoPublica } from "@/lib/formulario/visao";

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
    return NextResponse.json({ error: "Não conseguimos abrir agora. Tente de novo." }, { status: 500 });
  }
}

/**
 * Salva o rascunho: substitui a resposta inteira. Depois de enviado, só grava de
 * novo quem confirmou o CPF da compra (`.../liberar` volta o estado para rascunho);
 * aí corrige e envia de novo, até a produção começar.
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
    if (formularioEnviado(formulario)) return jaEnviado();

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

    const atualizado = await gravar(formulario, resposta as Record<string, unknown>);
    if (atualizado === "enviado") return jaEnviado();
    if (!atualizado) {
      return NextResponse.json(
        { conflito: true, error: "Este formulário foi alterado em outra aba ou aparelho. Recarregue a página para continuar." },
        { status: 409, headers: SEM_CACHE }
      );
    }
    return NextResponse.json(visaoPublica(atualizado), { headers: SEM_CACHE });
  } catch (erro) {
    logFormulario("salvar", 500, erro);
    return NextResponse.json({ error: "Não conseguimos salvar agora. Suas respostas continuam na tela." }, { status: 500 });
  }
}

type Formulario = NonNullable<Awaited<ReturnType<typeof formularioPorToken>>>;

/**
 * Grava a resposta com a versão `_v` que a tela leu. Se outra aba ou outro
 * aparelho gravou antes, a versão não bate e nada é gravado (devolve null), para
 * uma não apagar a outra sem aviso. Resposta sem `_v` (tela antiga) grava como antes.
 * A trava compara o próprio texto da resposta, não `atualizadoEm`: o horário no
 * Postgres tem microssegundos e o do Prisma só milésimos, e nunca batia em linha
 * gravada fora do app. Upload de arquivo mexe só em `arquivos` e não atrapalha.
 * Só grava em rascunho: se o envio chegou no meio, devolve "enviado" em vez de
 * destrancar o formulário.
 */
async function gravar(formulario: Formulario, resposta: Record<string, unknown>) {
  let atual: Pick<Formulario, "resposta" | "estado"> = formulario;
  for (let tentativa = 0; tentativa < 6; tentativa++) {
    if (atual.estado !== "rascunho") return "enviado" as const;
    const versao = Number(lerResposta(atual.resposta)._v) || 0;
    if (typeof resposta._v === "number" && resposta._v !== versao) return null;
    const { count } = await prisma.formularioCliente.updateMany({
      where: { id: formulario.id, resposta: atual.resposta, estado: "rascunho" },
      data: { resposta: JSON.stringify({ ...resposta, _v: versao + 1 }) },
    });
    if (count === 1) return prisma.formularioCliente.findUnique({ where: { id: formulario.id } });
    const relido = await prisma.formularioCliente.findUnique({ where: { id: formulario.id }, select: { resposta: true, estado: true } });
    if (!relido) return null;
    atual = relido;
  }
  throw new Error("Concorrência ao salvar o formulário");
}
