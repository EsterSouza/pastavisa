import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth/authorization";
import { gerarToken, validadeDoLink } from "@/lib/formulario/acesso";
import { cpfDaCompra, cpfValido } from "@/lib/formulario/cpf";
import { itemDaLista } from "@/lib/formulario/interna";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Lista para a tela interna: só quem é e em que pé está, sem as respostas. */
export async function GET() {
  const negado = await requireAdmin();
  if (negado) return negado;
  const formularios = await prisma.formularioCliente.findMany({ orderBy: { atualizadoEm: "desc" }, take: 500 });
  return NextResponse.json({ formularios: formularios.map(itemDaLista) }, { headers: { "Cache-Control": "no-store, private" } });
}

const campo = (v: unknown, max = 200) => (typeof v === "string" && v.trim() ? v.trim().slice(0, max) : null);

/**
 * Cria o link do formulário para uma compra (rota interna, exige login).
 * Decisão de 03/12/2026: a Ester aperta o botão; a venda pode vir digitada ou,
 * quando existir a fila do ERP, com `vendaId` e `origem: "erp"`. O token só
 * aparece nesta resposta: o banco guarda o hash. O CPF de quem comprou (opcional)
 * vira só máscara e HMAC (`lib/formulario/cpf.ts`) e não volta na resposta.
 */
export async function POST(req: NextRequest) {
  // O middleware já barra quem não é administradora; aqui é a segunda tranca.
  const negado = await requireAdmin();
  if (negado) return negado;

  const corpo = (await req.json().catch(() => null)) as Record<string, unknown> | null;
  const nome = campo(corpo?.nome);
  const versao = campo(corpo?.versao, 40);
  if (!nome) return NextResponse.json({ error: "Informe o nome da cliente." }, { status: 400 });
  const temCpf = corpo?.cpf !== undefined && corpo?.cpf !== null && corpo?.cpf !== "";
  const cpf = temCpf ? corpo?.cpf : null;
  if (temCpf && !cpfValido(cpf)) return NextResponse.json({ error: "CPF inválido. Mande como texto, com 11 dígitos." }, { status: 400 });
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
      ...(cpf ? cpfDaCompra(cpf) : {}),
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
