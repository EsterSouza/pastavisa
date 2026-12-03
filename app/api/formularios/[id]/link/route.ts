import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth/authorization";
import { gerarToken, validadeDoLink } from "@/lib/formulario/acesso";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Gera outro link para o mesmo formulário (rota interna). O anterior deixa de
 * abrir na hora; o rascunho continua. Serve para link vencido ou extraviado, e
 * zera a trava de tentativas de CPF (a Ester libera quem errou demais).
 */
export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  // O middleware já barra quem não é administradora; aqui é a segunda tranca.
  const negado = await requireAdmin();
  if (negado) return negado;

  const atual = await prisma.formularioCliente.findUnique({ where: { id: params.id }, select: { id: true } });
  if (!atual) return NextResponse.json({ error: "Formulário não encontrado." }, { status: 404 });

  const { token, tokenHash } = gerarToken();
  const formulario = await prisma.formularioCliente.update({
    where: { id: atual.id },
    data: { tokenHash, expiraEm: validadeDoLink(), liberarErros: 0, liberarBloqueadoAte: null },
  });
  return NextResponse.json(
    { id: formulario.id, link: `${req.nextUrl.origin}/formulario/${token}`, expiraEm: formulario.expiraEm },
    { headers: { "Cache-Control": "no-store" } }
  );
}
