import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { conferirChaveIntegracao } from "@/lib/integracao/chave";
import { lerRespostaRecebida, TAMANHO_MAXIMO_RESPOSTA } from "@/lib/integracao/resposta-formulario";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const SEM_CACHE = { "Cache-Control": "no-store" };

/**
 * Recebe do app Formulários a resposta enviada pela cliente (03/12/2026). Só
 * servidor a servidor, com a chave `FORMULARIOS_INTEGRACAO_CHAVE`. Reenviar a
 * mesma resposta (a cliente corrigiu) atualiza a linha; depois que a pasta entrou
 * em produção, a resposta não muda mais por aqui. Log sem dado da cliente.
 */
export async function POST(req: NextRequest) {
  const negado = conferirChaveIntegracao(req, "FORMULARIOS_INTEGRACAO_CHAVE");
  if (negado) return negado;

  const bruto = await req.text();
  if (bruto.length > TAMANHO_MAXIMO_RESPOSTA) return NextResponse.json({ error: "Resposta grande demais." }, { status: 413, headers: SEM_CACHE });
  let corpo: unknown;
  try {
    corpo = JSON.parse(bruto);
  } catch {
    return NextResponse.json({ error: "JSON inválido." }, { status: 400, headers: SEM_CACHE });
  }
  const r = lerRespostaRecebida(corpo);
  if (typeof r === "string") return NextResponse.json({ error: r }, { status: 400, headers: SEM_CACHE });

  const campos = {
    formulario: r.formulario,
    compraNome: r.compraNome,
    compraEmail: r.compraEmail,
    compraVersao: r.compraVersao,
    vendaId: r.vendaId,
    dados: JSON.stringify(r.dados),
    arquivos: JSON.stringify(r.arquivos),
    pendencias: r.pendencias ? JSON.stringify(r.pendencias) : null,
    leitura: r.leitura ? JSON.stringify(r.leitura) : null,
    aceiteEm: r.aceiteEm,
    aceiteNome: r.aceiteNome,
    enviadaEm: r.enviadaEm,
  };
  const atual = await prisma.respostaFormulario.findUnique({ where: { origemId: r.origemId }, select: { id: true, pastaId: true } });
  if (atual?.pastaId) {
    console.info(JSON.stringify({ rota: "integracao/formularios", status: 409, id: atual.id }));
    return NextResponse.json({ error: "A pasta desta resposta já está em produção." }, { status: 409, headers: SEM_CACHE });
  }
  const gravada = atual
    ? await prisma.respostaFormulario.update({ where: { id: atual.id }, data: campos, select: { id: true } })
    : await prisma.respostaFormulario.create({ data: { origemId: r.origemId, ...campos }, select: { id: true } });
  console.info(JSON.stringify({ rota: "integracao/formularios", status: atual ? 200 : 201, id: gravada.id }));
  return NextResponse.json({ id: gravada.id, atualizada: !!atual }, { status: atual ? 200 : 201, headers: SEM_CACHE });
}
