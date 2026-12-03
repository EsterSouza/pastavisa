import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { gerarToken, validadeDoLink } from "@/lib/formulario/acesso";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const campo = (v: unknown, max = 200) => (typeof v === "string" && v.trim() ? v.trim().slice(0, max) : null);

/**
 * Cria o link do formulário para uma compra (rota interna, exige login).
 * Decisão de 03/12/2026: a Ester aperta o botão; a venda pode vir digitada ou,
 * quando existir a fila do ERP, com `vendaId` e `origem: "erp"`. O token só
 * aparece nesta resposta: o banco guarda o hash.
 */
export async function POST(req: NextRequest) {
  const corpo = (await req.json().catch(() => null)) as Record<string, unknown> | null;
  const nome = campo(corpo?.nome);
  const versao = campo(corpo?.versao, 40);
  if (!nome) return NextResponse.json({ error: "Informe o nome da cliente." }, { status: 400 });
  const vendaId = campo(corpo?.vendaId, 80);
  if (vendaId && (await prisma.formularioCliente.findUnique({ where: { vendaId }, select: { id: true } }))) {
    return NextResponse.json({ error: "Esta venda já tem formulário." }, { status: 409 });
  }

  const { token, tokenHash } = gerarToken();
  const formulario = await prisma.formularioCliente.create({
    data: {
      tokenHash,
      compraNome: nome,
      compraEmail: campo(corpo?.email),
      compraVersao: versao,
      vendaId,
      vendaOrigem: vendaId ? campo(corpo?.origem, 20) ?? "erp" : "manual",
      expiraEm: validadeDoLink(),
    },
  });
  return NextResponse.json(
    { id: formulario.id, link: `${req.nextUrl.origin}/formulario/${token}`, expiraEm: formulario.expiraEm },
    { status: 201, headers: { "Cache-Control": "no-store" } }
  );
}
