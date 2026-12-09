import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { isManagedStorageReference, isRemoteReference, storageFileExists } from "@/lib/file-storage";
import { formularioPorToken, limitar, logFormulario, naoEncontrado, SEM_CACHE } from "@/lib/formulario/acesso";
import { lerArquivos, type ArquivosFormulario } from "@/lib/formulario/arquivos";
import { bloqueios, calcularPendencias, paraCliente } from "@/lib/formulario/pendencias";
import { dadosDaCompra, formularioEnviado, formularioTravado, jaEnviado, lerResposta, visaoPublica } from "@/lib/formulario/visao";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Params = { params: { token: string } };

/** Campos de arquivo que travam o envio (seção 4 do handoff do formulário). */
const CHAVES_OBRIGATORIAS = ["espaco", "salas", "banheiro", "dml", "abrigo", "projeto", "logo", "rubrica"];

/**
 * Envia a resposta salva. O servidor refaz as pendências e recusa o envio sem
 * fotos (ou projeto), logo, aceite e rubrica, não importa o que a tela diga.
 * Grava o aceite (data e nome de quem assinou) em colunas próprias, que não
 * mudam se a cliente corrigir a resposta depois.
 */
export async function POST(req: NextRequest, { params }: Params) {
  const limite = limitar(req, "enviar");
  if (limite) return limite;
  let formularioId: string | undefined;
  try {
    const formulario = await formularioPorToken(params.token);
    if (!formulario) return naoEncontrado();
    formularioId = formulario.id;
    if (formularioTravado(formulario)) {
      return NextResponse.json({ error: "A produção da sua pasta já começou." }, { status: 409 });
    }
    // Reenviar sem corrigir regravaria a data do aceite só com o link.
    if (formularioEnviado(formulario)) return jaEnviado();

    const resposta = lerResposta(formulario.resposta);
    const arquivos = await arquivosQueChegaram(formulario.id, lerArquivos(formulario.arquivos));
    const pendencias = calcularPendencias(resposta, arquivos, dadosDaCompra(formulario));
    const travas = bloqueios(pendencias);
    if (travas.length) {
      return NextResponse.json(
        { error: "Ainda falta o que é obrigatório para enviar.", bloqueios: travas.map((p) => p.texto) },
        { status: 422, headers: SEM_CACHE }
      );
    }

    const agora = new Date();
    // Grava só se nada mudou desde a conferência acima (resposta e arquivos são os
    // mesmos que passaram pelas pendências) e se ainda é rascunho.
    const { count } = await prisma.formularioCliente.updateMany({
      where: { id: formulario.id, estado: "rascunho", pastaId: null, resposta: formulario.resposta, arquivos: formulario.arquivos },
      data: {
        estado: "enviada",
        enviadoEm: agora,
        pendencias: JSON.stringify(pendencias),
        aceiteEm: agora,
        // Sem campo de nome desde 03/12: quem aceita é quem comprou, e a assinatura é a prova.
        aceiteNome: String(resposta.rubNome || formulario.compraNome || "").trim().slice(0, 200) || null,
        autorizaUso: typeof resposta.autoriza === "string" ? resposta.autoriza.slice(0, 40) : null,
      },
    });
    if (!count) {
      return NextResponse.json(
        { error: "Suas respostas mudaram enquanto enviava. Clique em Enviar de novo." },
        { status: 409, headers: SEM_CACHE }
      );
    }
    const enviado = await prisma.formularioCliente.findUnique({ where: { id: formulario.id } });
    if (!enviado) return naoEncontrado();
    return NextResponse.json(
      { ...visaoPublica(enviado), pendencias: paraCliente(pendencias) },
      { headers: SEM_CACHE }
    );
  } catch (erro) {
    logFormulario("enviar", 500, erro, formularioId);
    return NextResponse.json({ error: "Não conseguimos enviar agora. Suas respostas continuam salvas." }, { status: 500 });
  }
}

/**
 * Nos campos obrigatórios, só conta arquivo que está mesmo no Storage e dentro
 * da área deste formulário. O upload direto é anotado na assinatura, antes de o
 * navegador mandar o arquivo; aqui se confirma que ele chegou.
 */
async function arquivosQueChegaram(id: string, arquivos: ArquivosFormulario): Promise<ArquivosFormulario> {
  const conferidos: ArquivosFormulario = { ...arquivos };
  const area = `/storage/formularios/${id}/`;
  await Promise.all(
    CHAVES_OBRIGATORIAS.map(async (chave) => {
      const lista = arquivos[chave] ?? [];
      for (const arquivo of lista) {
        const local = !isRemoteReference(arquivo.ref);
        const naArea = local
          ? arquivo.ref.replace(/\\/g, "/").includes(area)
          : isManagedStorageReference(arquivo.ref, "formularios") && arquivo.ref.includes(area);
        if (naArea && (await storageFileExists(arquivo.ref))) {
          conferidos[chave] = [arquivo];
          return;
        }
      }
      delete conferidos[chave];
    })
  );
  return conferidos;
}
