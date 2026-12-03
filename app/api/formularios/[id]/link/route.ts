import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { gerarToken, validadeDoLink } from "@/lib/formulario/acesso";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Gera outro link para o mesmo formulário (rota interna). O anterior deixa de
 * abrir na hora; o rascunho continua. Serve para link vencido ou extraviado.
 */
export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  const atual = await prisma.formularioCliente.findUnique({ where: { id: params.id }, select: { id: true } });
  if (!atual) return NextResponse.json({ error: "Formulário não encontrado." }, { status: 404 });

  const { token, tokenHash } = gerarToken();
  const formulario = await prisma.formularioCliente.update({
    where: { id: atual.id },
    data: { tokenHash, expiraEm: validadeDoLink() },
  });
  return NextResponse.json(
    { id: formulario.id, link: `${req.nextUrl.origin}/formulario/${token}`, expiraEm: formulario.expiraEm },
    { headers: { "Cache-Control": "no-store" } }
  );
}
