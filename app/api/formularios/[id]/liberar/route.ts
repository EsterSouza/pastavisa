import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth/authorization";
import { cpfDaCompra, cpfValido } from "@/lib/formulario/cpf";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Rota interna (só administradora): a Ester libera para corrigir um formulário já
 * enviado, sem o CPF da cliente. Serve para compra sem CPF, cliente travada por
 * erro e CPF errado na compra; nesse caso manda `cpf` e ele é trocado (só máscara
 * e HMAC, como na criação). Zera a trava de tentativas. Não libera em produção.
 * Com `soCpf: true`, só grava o CPF (máscara, HMAC e cifrado) e não mexe no estado.
 */
export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  const negado = await requireAdmin();
  if (negado) return negado;

  const corpo = (await req.json().catch(() => null)) as { cpf?: unknown; soCpf?: unknown } | null;
  const trocaCpf = corpo?.cpf !== undefined && corpo?.cpf !== null && corpo?.cpf !== "";
  if (trocaCpf && !cpfValido(corpo?.cpf)) {
    return NextResponse.json({ error: "CPF inválido. Mande como texto, com 11 dígitos." }, { status: 400 });
  }

  const soCpf = corpo?.soCpf === true;
  if (soCpf && !trocaCpf) return NextResponse.json({ error: "Digite o CPF." }, { status: 400 });
  const { count } = await prisma.formularioCliente.updateMany({
    where: { id: params.id, pastaId: null },
    data: {
      ...(soCpf ? {} : { estado: "rascunho", liberarErros: 0, liberarBloqueadoAte: null }),
      ...(trocaCpf ? cpfDaCompra(corpo?.cpf) : {}),
    },
  });
  if (!count) {
    const existe = await prisma.formularioCliente.findUnique({ where: { id: params.id }, select: { id: true } });
    return existe
      ? NextResponse.json({ error: "A produção dessa pasta já começou." }, { status: 409 })
      : NextResponse.json({ error: "Formulário não encontrado." }, { status: 404 });
  }
  return NextResponse.json({ id: params.id, liberado: !soCpf, cpfTrocado: trocaCpf }, { headers: { "Cache-Control": "no-store" } });
}
