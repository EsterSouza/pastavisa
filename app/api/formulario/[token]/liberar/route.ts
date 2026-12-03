import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { formularioPorToken, limitar, logFormulario, naoEncontrado, SEM_CACHE } from "@/lib/formulario/acesso";
import { cpfConfere } from "@/lib/formulario/cpf";
import { edicaoLivreAte, formularioEnviado, formularioTravado, visaoPublica } from "@/lib/formulario/visao";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Params = { params: { token: string } };

/** Tentativas antes de travar; a trava dura 24 h ou até a Ester liberar. */
const TENTATIVAS = 5;
const TRAVA_MS = 24 * 60 * 60 * 1000;

/**
 * Libera para corrigir um formulário já enviado (03/12/2026, pedido da Ester).
 * Nas 24 h depois do envio basta o link. Depois, só o link não dá, porque ele
 * pode ter sido repassado: a cliente digita o CPF
 * da compra; o servidor compara com o HMAC (o CPF nunca é gravado nem registrado
 * em log) e, se conferir, volta o estado para rascunho. Ela corrige e envia de novo.
 *
 * Auditoria de 03/12: a tentativa é gasta ANTES de comparar, numa gravação só,
 * condicionada a não estar travado e a ter tentativa sobrando. Assim pedidos em
 * paralelo não furam o limite: no máximo 5 chegam à comparação. A trava não zera o
 * contador; só a trava vencida (ou a Ester) zera. O limite por IP é só um reforço.
 */
export async function POST(req: NextRequest, { params }: Params) {
  const limite = limitar(req, "liberar");
  if (limite) return limite;
  let formularioId: string | undefined;
  try {
    const formulario = await formularioPorToken(params.token);
    if (!formulario) return naoEncontrado();
    const id = (formularioId = formulario.id);
    if (formularioTravado(formulario)) return emProducao();
    if (!formularioEnviado(formulario)) return NextResponse.json(visaoPublica(formulario), { headers: SEM_CACHE });
    // Nas 24 h depois do envio, editar não pede CPF (pedido da Ester, 03/12).
    if (edicaoLivreAte(formulario)) {
      await prisma.formularioCliente.updateMany({ where: { id, estado: "enviada", pastaId: null }, data: { estado: "rascunho" } });
      const atual = await prisma.formularioCliente.findUnique({ where: { id } });
      if (!atual) return naoEncontrado();
      if (formularioTravado(atual)) return emProducao();
      logFormulario("liberar", 200, undefined, id);
      return NextResponse.json(visaoPublica(atual), { headers: SEM_CACHE });
    }
    if (!formulario.compraCpfHash) {
      return NextResponse.json(
        { semCpf: true, error: "Para corrigir, fale com a Ester. Ela libera o formulário para você." },
        { status: 409, headers: SEM_CACHE }
      );
    }

    const agora = new Date();
    // Trava vencida: recomeça a contagem.
    await prisma.formularioCliente.updateMany({
      where: { id, liberarBloqueadoAte: { lte: agora } },
      data: { liberarBloqueadoAte: null, liberarErros: 0 },
    });
    // Gasta a tentativa antes de comparar.
    const reserva = await prisma.formularioCliente.updateMany({
      where: { id, estado: "enviada", pastaId: null, liberarBloqueadoAte: null, liberarErros: { lt: TENTATIVAS } },
      data: { liberarErros: { increment: 1 } },
    });
    if (!reserva.count) return await semTentativa(id, agora);

    const corpo = (await req.json().catch(() => null)) as { cpf?: unknown } | null;
    if (!cpfConfere(corpo?.cpf, formulario.compraCpfHash)) {
      const linha = await prisma.formularioCliente.findUnique({ where: { id }, select: { liberarErros: true } });
      const erros = linha?.liberarErros ?? TENTATIVAS;
      logFormulario("liberar", 403, undefined, id);
      if (erros >= TENTATIVAS) return await travar(id, agora);
      return NextResponse.json(
        { error: "Esse CPF não é o da compra. Confira e tente de novo.", restantes: TENTATIVAS - erros },
        { status: 403, headers: SEM_CACHE }
      );
    }

    // Só sai de "enviada" se ainda não travou nem entrou em produção no meio.
    const { count } = await prisma.formularioCliente.updateMany({
      where: { id, estado: "enviada", pastaId: null, liberarBloqueadoAte: null },
      data: { estado: "rascunho", liberarErros: 0 },
    });
    const atual = await prisma.formularioCliente.findUnique({ where: { id } });
    if (!atual) return naoEncontrado();
    if (!count) {
      if (formularioTravado(atual)) return emProducao();
      if (atual.liberarBloqueadoAte) return bloqueado(atual.liberarBloqueadoAte);
    }
    logFormulario("liberar", 200, undefined, id);
    return NextResponse.json(visaoPublica(atual), { headers: SEM_CACHE });
  } catch (erro) {
    logFormulario("liberar", 500, erro, formularioId);
    return NextResponse.json({ error: "Não conseguimos conferir agora. Tente de novo." }, { status: 500, headers: SEM_CACHE });
  }
}

/** Sem tentativa sobrando: trava (se ainda não travou) ou explica por quê. */
async function semTentativa(id: string, agora: Date) {
  const linha = await prisma.formularioCliente.findUnique({
    where: { id },
    select: { estado: true, pastaId: true, liberarBloqueadoAte: true },
  });
  if (!linha) return naoEncontrado();
  if (linha.pastaId) return emProducao();
  if (linha.estado !== "enviada") {
    const atual = await prisma.formularioCliente.findUnique({ where: { id } });
    return atual ? NextResponse.json(visaoPublica(atual), { headers: SEM_CACHE }) : naoEncontrado();
  }
  if (linha.liberarBloqueadoAte) return bloqueado(linha.liberarBloqueadoAte);
  return travar(id, agora);
}

async function travar(id: string, agora: Date) {
  const ate = new Date(agora.getTime() + TRAVA_MS);
  // Só grava se ninguém travou antes; o contador fica como está.
  await prisma.formularioCliente.updateMany({ where: { id, liberarBloqueadoAte: null }, data: { liberarBloqueadoAte: ate } });
  const linha = await prisma.formularioCliente.findUnique({ where: { id }, select: { liberarBloqueadoAte: true } });
  logFormulario("liberar", 429, undefined, id);
  return bloqueado(linha?.liberarBloqueadoAte ?? ate);
}

const bloqueado = (ate: Date) =>
  NextResponse.json(
    { bloqueadoAte: ate, error: "Muitas tentativas com CPF errado. Tente de novo amanhã ou fale com a Ester." },
    { status: 429, headers: SEM_CACHE }
  );

const emProducao = () =>
  NextResponse.json({ error: "A produção da sua pasta já começou." }, { status: 409, headers: SEM_CACHE });
